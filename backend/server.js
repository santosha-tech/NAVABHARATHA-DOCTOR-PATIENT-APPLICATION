const express = require("express");
const cors = require("cors");

if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

// Safe Import for Expo SDK
let Expo = null;
let expo = null;
try {
    const expoSdk = require('expo-server-sdk');
    Expo = expoSdk.Expo;
    expo = new Expo({ accessToken: process.env.EXPO_ACCESS_TOKEN });
    console.log("✅ Expo SDK Initialized Successfully");
} catch (error) {
    console.error("❌ Failed to load 'expo-server-sdk'. Push notifications will be disabled.");
    console.error("Error details:", error.message);
}

const app = express();
app.enable('trust proxy'); // Required for Azure App Service
app.use(cors({
    origin: '*', // Allow all origins (Doctor App, Patient App, Web)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logging disabled for production
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const { getPool, sql } = require("./db");
let sendPushNotification;
// Replace the existing push module loading with Expo SDK implementation
sendPushNotification = async (targetPushToken, title, body, data = {}) => {
    if (!expo) {
        console.warn("Expo SDK not initialized. Cannot send push.");
        return;
    }

    // Ensure tokens is an array
    const tokens = Array.isArray(targetPushToken) ? targetPushToken : [targetPushToken];

    // Filter valid tokens
    const validTokens = tokens.filter(t => Expo.isExpoPushToken(t));
    if (validTokens.length === 0) {
        console.error("No valid Expo push tokens found.");
        return;
    }

    // Construct message objects
    const messages = validTokens.map(token => ({
        to: token,
        sound: 'default',
        title: title,
        body: body,
        data: data,
        channelId: 'high_importance_channel', // REQUIRED for Android Heads-up
        priority: 'high',                     // REQUIRED for Android Heads-up
        _displayInForeground: true,           // iOS foreground display hint
    }));


    // Debug Log
    console.log('Sending Notification -> Title:', title, 'Body:', body);

    // Chunking (Throttling)
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
        try {
            const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
            console.log("Push Tickets:", ticketChunk);
            tickets.push(...ticketChunk);

            // Log errors from tickets immediately
            ticketChunk.forEach((ticket) => {
                if (ticket.status === 'error') {
                    console.error(`Error sending notification: ${ticket.message}`);
                    if (ticket.details && ticket.details.error) {
                        console.error(`Error code: ${ticket.details.error}`);
                    }
                }
            });

        } catch (error) {
            console.error("Error sending push notifications chunk:", error);
        }
    }

    return tickets;
};

// New Requested Endpoint
app.post("/send-notification", async (req, res) => {
    try {
        const { expoPushToken, message, title, data } = req.body;
        if (!expoPushToken || !message) {
            return res.status(400).json({ error: "Missing expoPushToken or message" });
        }

        const tickets = await sendPushNotification(expoPushToken, title || "Notification", message, data || {});
        res.json({ status: "success", tickets });
    } catch (err) {
        console.error("/send-notification error:", err);
        res.status(500).json({ error: err.message });
    }
});


process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason, p) => {
    console.error('UNHANDLED REJECTION:', reason);
});


// App initialization moved to top
// Health Check Route (For Azure Probes)

// ✅ Health Check Route (For Azure Probes)
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", message: "Server is running" });
});

// ✅ Root Route (Fallback for default Health Probes)
app.get("/", (req, res) => {
    res.status(200).send("TokensBoy Backend is Running 🚀");
});

// ---------- 🔓 Doctor Login (Moved to Top) ----------
app.post("/api/navabharath/doctor/login", async (req, res) => {
    try {
        const { userId, password } = req.body;
        if (!userId || !password) {
            return res.status(400).json({ status: "error", message: "Missing credentials" });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input("UserId", userId)
            .input("Password", password)
            .query("SELECT UserId, IsTempPassword, DoctorId FROM dbo.DoctorLogins WHERE UserId = @UserId AND Password = @Password AND IsActive = 1");

        if (result.recordset.length === 0) {
            return res.status(401).json({ status: "error", message: "Invalid User ID or Password" });
        }

        const loginInfo = result.recordset[0];
        let doctor = null;

        if (loginInfo.DoctorId) {
            const docRes = await pool.request()
                .input("DoctorId", loginInfo.DoctorId)
                .query("SELECT * FROM dbo.Doctors WHERE DoctorId = @DoctorId");
            doctor = docRes.recordset[0];
        }

        res.json({
            status: "success",
            message: "Login successful",
            userId: loginInfo.UserId,
            isTempPassword: loginInfo.IsTempPassword,
            doctorId: loginInfo.DoctorId,
            doctor
        });
    } catch (err) {
        console.error("Doctor login error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Get Doctor Profile (For Dashboard)
app.get("/api/navabharath/doctors/profile/:userId", async (req, res) => {
    try {
        const { userId } = req.params;
        const pool = await getPool();
        // Try finding by UserId OR DoctorId
        const result = await pool.request()
            .input("Id", userId)
            .query("SELECT * FROM dbo.Doctors WHERE UserId = @Id OR DoctorId = @Id");

        if (result.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Doctor not found" });
        }

        res.json({ status: "success", doctor: result.recordset[0] });
    } catch (err) {
        console.error("Fetch doctor profile error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});


// 🚀 OPTIMIZATION: Lightweight Doctor Preview (2026-01-12)
// Use this for lists and initial loads instead of full profile.
app.get("/api/navabharath/patient/doctor-preview/:doctorId", async (req, res) => {
    try {
        const { doctorId } = req.params;
        const pool = await getPool();

        // Only fetch UI-critical fields
        const result = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT 
                    FullName, 
                    Specialization, 
                    ClinicName, 
                    ClinicAddress, 
                    ProfilePhotoUrl,
                    IsActive 
                FROM dbo.Doctors 
                WHERE DoctorId = @Did
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Doctor not found" });
        }

        res.json({ status: "success", doctor: result.recordset[0] });
    } catch (err) {
        console.error("Preview error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// ---------- 👤 Patient Public & Slot APIs ----------

// [REMOVED DUPLICATE OLD ENDPOINTS for doctors, slots, and book - See "NEW PATIENT APP ENDPOINTS" section at bottom]

// Queue Status
app.get("/api/navabharath/queue-status/:doctorId", async (req, res) => {
    try {
        const { doctorId } = req.params;
        const pool = await getPool();
        const today = new Date().toISOString().split('T')[0];

        // 🚀 OPTIMIZATION: Fetch Tokens, Settings, and Availability in PARALLEL
        const [tokens, settings, slotCheck] = await Promise.all([
            // 1. Get Tokens
            pool.request()
                .input("DoctorId", doctorId)
                .input("Date", today)
                .query(`
                SELECT t.Status, s.StartTime, t.TokenNumber 
                FROM dbo.Tokens t 
                JOIN dbo.Slots s ON t.SlotId = s.SlotId 
                WHERE t.DoctorId = @DoctorId AND s.SlotDate = @Date AND t.Status <> 'Cancelled'
                ORDER BY s.StartTime ASC
            `),
            // 2. Get Slot Duration
            pool.request()
                .input("Did", doctorId)
                .query("SELECT SlotDurationMinutes FROM dbo.DoctorScheduleSettings WHERE DoctorId = @Did"),
            // 3. Check Availability
            pool.request()
                .input("Did", doctorId)
                .input("Date", today)
                .query(`
                SELECT COUNT(*) as Available 
                FROM dbo.Slots s
                WHERE s.DoctorId = @Did 
                  AND s.SlotDate = @Date 
                  AND s.IsActive = 1
                  AND (SELECT COUNT(*) FROM dbo.Tokens t WHERE t.SlotId = s.SlotId AND t.Status NOT IN ('Cancelled', 'Rescheduled')) < s.MaxTokens
            `)
        ]);

        const duration = settings.recordset[0]?.SlotDurationMinutes || 5;
        const availableSlots = slotCheck.recordset[0]?.Available || 0;

        // Calculate Queue Metrics
        const allTokens = tokens.recordset; // All non-cancelled tokens
        const totalInQueue = allTokens.length;
        // Strict check for Serving/InRoom status
        const inRoom = allTokens.find(t => t.Status === 'InRoom' || t.Status === 'Serving');
        const completed = allTokens.filter(t => t.Status === 'Completed').length;

        // Waiting count: Those who have not completed yet (Booked, Pending, Waiting, InRoom)
        const waitingCount = allTokens.filter(t => ['Booked', 'Pending', 'Waiting', 'InRoom', 'Serving'].includes(t.Status)).length;

        const estimatedWaitTime = waitingCount * duration;

        // Logic to determine Current Token
        // STRICT RULE: Only set currentToken if status is explicitly InRoom/Serving
        let currentToken = null;
        if (inRoom) {
            currentToken = inRoom.TokenNumber;
        }
        // ELSE: Remain null. Do NOT guess based on order.

        // Determine Next Available Token (for booking)
        let nextAvailableToken = null;
        if (availableSlots > 0) {
            // Basic logic: Max Token + 1
            const maxToken = allTokens.length > 0 ? Math.max(...allTokens.map(t => t.TokenNumber || 0)) : 0;
            nextAvailableToken = maxToken + 1;
        }

        res.json({
            status: "success",
            data: {
                currentToken,        // Null unless strictly serving
                nextAvailableToken,
                estimatedWaitTime,
                totalInQueue: waitingCount, // Active queue count
                progressPercentage: totalInQueue > 0 ? (completed / totalInQueue) * 100 : 0
            }
        });
    } catch (err) {
        console.error("Queue status error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Version check endpoint
app.get("/api/navabharath/version", (req, res) => {
    res.json({ status: "success", version: "1.2-notification-prefs", timestamp: new Date() });
});

// ==========================================
// 🛠️ MIGRATION: Add Notification Prefs
// ==========================================
(async () => {
    try {
        const pool = await getPool();

        // 1. Add DelayNotices
        const checkDelay = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Patients' AND COLUMN_NAME = 'DelayNotices'");
        if (checkDelay.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Patients ADD DelayNotices BIT DEFAULT 1 WITH VALUES");

        }

        // 2. Add PromotionalUpdates
        const checkPromo = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Patients' AND COLUMN_NAME = 'PromotionalUpdates'");
        if (checkPromo.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Patients ADD PromotionalUpdates BIT DEFAULT 0 WITH VALUES");

        }
        // 3. Add PushToken (Patient)
        const checkPush = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Patients' AND COLUMN_NAME = 'PushToken'");
        if (checkPush.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Patients ADD PushToken NVARCHAR(MAX) NULL");
        }

    } catch (err) {
        console.error("Migration Error (Patients):", err);
    }
})();


// ==========================================
// 👤 Patient Profile Updates
// ==========================================
// ==========================================
// 🛠️ MIGRATION: Add Notification Prefs (Doctors)
// ==========================================
(async () => {
    try {
        const pool = await getPool();

        // 1. NewBookings
        const checkBookings = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'NewBookingsPref'");
        if (checkBookings.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD NewBookingsPref BIT DEFAULT 1 WITH VALUES");

        }

        // 2. PatientArrivals
        const checkArrivals = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'PatientArrivalsPref'");
        if (checkArrivals.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD PatientArrivalsPref BIT DEFAULT 1 WITH VALUES");

        }

        // 3. WaitTimeAlerts
        const checkWaitTime = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'WaitTimeAlertsPref'");
        if (checkWaitTime.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD WaitTimeAlertsPref BIT DEFAULT 1 WITH VALUES");

        }

        // 4. ProfilePhotoUrl
        const checkPhoto = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'ProfilePhotoUrl'");
        if (checkPhoto.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD ProfilePhotoUrl NVARCHAR(MAX) NULL");
        } else {
            // Existing column might be too small (e.g. VARCHAR(255)), force resize to MAX
            await pool.request().query("ALTER TABLE dbo.Doctors ALTER COLUMN ProfilePhotoUrl NVARCHAR(MAX) NULL");
        }

        // 5. IsActive
        const checkActive = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'IsActive'");
        if (checkActive.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD IsActive BIT DEFAULT 1 WITH VALUES");
        }

        // 6. SlotDurationMinutes
        const checkDuration = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'SlotDurationMinutes'");
        if (checkDuration.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD SlotDurationMinutes INT DEFAULT 5 WITH VALUES");
        }

        // 7. Session Times (Check and Add individually to be safe)
        const cols = ['MorningSessionStart', 'MorningSessionEnd', 'EveningSessionStart', 'EveningSessionEnd'];
        for (const col of cols) {
            const check = await pool.request().query(`SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = '${col}'`);
            if (check.recordset.length === 0) {
                await pool.request().query(`ALTER TABLE dbo.Doctors ADD ${col} VARCHAR(20) NULL`);
            }
        }

        // 8. Override Reason & Type (for DoctorDateSchedules)
        const checkOverrideReason = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorDateSchedules' AND COLUMN_NAME = 'OverrideReason'");
        if (checkOverrideReason.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.DoctorDateSchedules ADD OverrideReason NVARCHAR(255) NULL");
        }
        const checkOverrideType = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorDateSchedules' AND COLUMN_NAME = 'OverrideType'");
        if (checkOverrideType.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.DoctorDateSchedules ADD OverrideType NVARCHAR(50) NULL");
        }

        // 9. Add PushToken (Doctors)
        const checkDocPush = await pool.request().query("SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Doctors' AND COLUMN_NAME = 'PushToken'");
        if (checkDocPush.recordset.length === 0) {
            await pool.request().query("ALTER TABLE dbo.Doctors ADD PushToken NVARCHAR(MAX) NULL");
        }

    } catch (err) {
        console.error("Doctor Prefs Migration Error:", err);
    }
})();


// 👨‍⚕️ Doctor Profile Updates
// ==========================================

// Register Clinic (First time setup)


app.post("/api/navabharath/doctor/update-profile", async (req, res) => {
    try {
        const {
            userId, doctorId,
            newBookings, patientArrivals, waitTimeAlerts, // Prefs
            clinicName, clinicAddress, specialization,    // Other info
            profileImage                                  // Profile Photo (Base64)
        } = req.body;

        if (!userId && !doctorId) {
            return res.status(400).json({ status: "error", message: "Missing userId or doctorId" });
        }

        const pool = await getPool();

        // Dynamic update query
        let updateFields = [];
        if (newBookings !== undefined) updateFields.push("NewBookingsPref = @NewBookings");
        if (patientArrivals !== undefined) updateFields.push("PatientArrivalsPref = @PatientArrivals");
        if (waitTimeAlerts !== undefined) updateFields.push("WaitTimeAlertsPref = @WaitTimeAlerts");

        if (clinicName !== undefined) updateFields.push("ClinicName = @ClinicName");
        if (clinicAddress !== undefined) updateFields.push("ClinicAddress = @ClinicAddress");
        if (specialization !== undefined) updateFields.push("Specialization = @Specialization");
        if (profileImage !== undefined) updateFields.push("ProfilePhotoUrl = @ProfilePhotoUrl");

        if (updateFields.length === 0) {
            return res.json({ status: "success", message: "No changes detected" });
        }

        let whereClause = "";
        if (doctorId) whereClause = "DoctorId = @Did";
        else whereClause = "UserId = @Uid";

        const query = `UPDATE dbo.Doctors SET ${updateFields.join(", ")} WHERE ${whereClause}`;

        const request = pool.request();
        if (doctorId) request.input("Did", doctorId);
        else request.input("Uid", userId);

        if (newBookings !== undefined) request.input("NewBookings", newBookings);
        if (patientArrivals !== undefined) request.input("PatientArrivals", patientArrivals);
        if (waitTimeAlerts !== undefined) request.input("WaitTimeAlerts", waitTimeAlerts);

        if (clinicName !== undefined) request.input("ClinicName", clinicName);
        if (clinicAddress !== undefined) request.input("ClinicAddress", clinicAddress);
        if (specialization !== undefined) request.input("Specialization", specialization);
        if (profileImage !== undefined) request.input("ProfilePhotoUrl", profileImage);

        await request.query(query);

        res.json({ status: "success", message: "Doctor profile updated" });

    } catch (err) {
        console.error("Update doctor profile error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});


app.post("/api/navabharath/patients/update", async (req, res) => {
    try {
        const { patientId, name, email, age, gender, delayNotices, promotionalUpdates } = req.body;

        if (!patientId) {
            return res.status(400).json({ status: "error", message: "Missing patientId" });
        }

        const pool = await getPool();

        // Dynamic update query
        let updateFields = [];
        if (name !== undefined) updateFields.push("FullName = @Name");
        if (email !== undefined) updateFields.push("Email = @Email");
        if (age !== undefined) updateFields.push("Age = @Age");
        if (gender !== undefined) updateFields.push("Gender = @Gender");
        if (delayNotices !== undefined) updateFields.push("DelayNotices = @DelayNotices");
        if (promotionalUpdates !== undefined) updateFields.push("PromotionalUpdates = @PromotionalUpdates");

        if (updateFields.length === 0) {
            return res.json({ status: "success", message: "No changes detected" });
        }

        const query = `UPDATE dbo.Patients SET ${updateFields.join(", ")} WHERE PatientId = @PatientId`;

        const request = pool.request().input("PatientId", patientId);
        if (name !== undefined) request.input("Name", name);
        if (email !== undefined) request.input("Email", email);
        if (age !== undefined) request.input("Age", age);
        if (gender !== undefined) request.input("Gender", gender);
        if (delayNotices !== undefined) request.input("DelayNotices", delayNotices);
        if (promotionalUpdates !== undefined) request.input("PromotionalUpdates", promotionalUpdates);

        await request.query(query);

        // Fetch updated data to return
        const updated = await pool.request()
            .input("Pid", patientId)
            .query("SELECT * FROM dbo.Patients WHERE PatientId = @Pid");

        res.json({
            status: "success",
            message: "Profile updated",
            patient: updated.recordset[0]
        });

    } catch (err) {
        console.error("Update profile error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});


// Patient Tokens
app.get("/api/navabharath/tokens/patient/:patientId", async (req, res) => {
    try {
        const { patientId } = req.params;
        const pool = await getPool();
        const result = await pool.request()
            .input("PatientId", patientId)
            .query(`
                SELECT t.*, s.SlotDate, s.StartTime, d.FullName as DoctorName, d.ClinicName
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                JOIN dbo.Doctors d ON t.DoctorId = d.DoctorId
                WHERE t.PatientId = @PatientId
                  AND t.Status != 'Cancelled'
                ORDER BY s.SlotDate DESC, s.StartTime DESC
            `);
        res.json({ status: "success", tokens: result.recordset });
    } catch (err) {
        res.status(500).json({ status: "error", message: "Server error" });
    }
});


// [REMOVED DUPLICATE UPDATE-PUSH-TOKEN ENDPOINTS]

// 7. Notifications
app.get("/api/navabharath/notifications/:patientId", async (req, res) => {
    try {
        const { patientId } = req.params;
        const pool = await getPool();
        const result = await pool.request()
            .input("PatientId", patientId)
            .query("SELECT * FROM dbo.Notifications WHERE PatientId = @PatientId ORDER BY CreatedAt DESC");

        res.json({ status: "success", notifications: result.recordset });
    } catch (err) {
        console.error("Get notifications error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Mark Notifications Read
app.post("/api/navabharath/notifications/mark-read", async (req, res) => {
    try {
        const { patientId } = req.body;
        const pool = await getPool();
        await pool.request()
            .input("PatientId", patientId)
            .query("UPDATE dbo.Notifications SET IsRead = 1 WHERE PatientId = @PatientId");
        res.json({ status: "success", message: "Notifications marked as read" });
    } catch (err) {
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Clear Notifications
app.delete("/api/navabharath/notifications/clear", async (req, res) => {
    try {
        const { patientId } = req.body;
        const pool = await getPool();
        await pool.request()
            .input("PatientId", patientId)
            .query("DELETE FROM dbo.Notifications WHERE PatientId = @PatientId");
        res.json({ status: "success", message: "Notifications cleared" });
    } catch (err) {
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Cancel Token
app.post("/api/navabharath/token/cancel", async (req, res) => {
    try {
        const { tokenId, patientId } = req.body;
        const pool = await getPool();

        // Fetch token details before cancellation
        const tokenRes = await pool.request()
            .input("TokenId", tokenId)
            .input("PatientId", patientId)
            .query("SELECT TokenNumber, DoctorId FROM dbo.Tokens WHERE TokenId = @TokenId AND PatientId = @PatientId");

        if (tokenRes.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Token not found" });
        }

        const { TokenNumber, DoctorId } = tokenRes.recordset[0];

        // Update token status to Cancelled
        await pool.request()
            .input("TokenId", tokenId)
            .input("PatientId", patientId)
            .query("UPDATE dbo.Tokens SET Status = 'Cancelled' WHERE TokenId = @TokenId AND PatientId = @PatientId");

        // Create notification for Patient
        if (patientId) {
            await pool.request()
                .input("Pid", patientId)
                .input("Title", "Booking Cancelled")
                .input("Message", `Your appointment #${TokenNumber} has been cancelled.`)
                .input("Type", "warning")
                .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

            // NEW: Send Real Push to Patient
            const patRes = await pool.request()
                .input("Pid", patientId)
                .query("SELECT PushToken FROM dbo.Patients WHERE PatientId = @Pid");
            const patientToken = patRes.recordset[0]?.PushToken;
            if (patientToken) {
                await sendPushNotification(patientToken, "Booking Cancelled ❌", `Your token #${TokenNumber} has been cancelled.`, { tokenId, status: 'Cancelled' });
            }
        }

        // Create notification for Doctor
        if (DoctorId) {
            await pool.request()
                .input("DocId", DoctorId)
                .input("Title", "Booking Cancelled")
                .input("Message", `Appointment #${TokenNumber} has been cancelled by Patient ${patientId}`)
                .input("Type", "warning")
                .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@DocId, @Title, @Message, @Type)");

            // NEW: Send Real Push to Doctor
            const docRes = await pool.request()
                .input("Did", DoctorId)
                .query("SELECT PushToken FROM dbo.Doctors WHERE DoctorId = @Did");
            const doctorToken = docRes.recordset[0]?.PushToken;
            if (doctorToken) {
                await sendPushNotification(doctorToken, "Appointment Cancelled 🚫", `Appointment #${TokenNumber} cancelled by patient`, { tokenId, status: 'Cancelled' });
            }
        }

        res.json({ status: "success", message: "Token cancelled" });
    } catch (err) {
        console.error("Cancel token error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// ---------- 🧪 Test Push Endpoint ----------
app.post("/api/navabharath/test/push", async (req, res) => {
    try {
        const { pushToken, title, body } = req.body;
        if (!pushToken) {
            return res.status(400).json({ status: "error", message: "Missing pushToken" });
        }

        const tickets = await sendPushNotification(pushToken, title || "Test Notification", body || "This is a test message from Backend", { test: true });

        res.json({ status: "success", tickets });
    } catch (err) {
        console.error("Test push error:", err);
        res.status(500).json({ status: "error", message: err.message });
    }
});

// Saved Patients Endpoints
app.get("/api/navabharath/patient/saved-patients/:patientId", async (req, res) => {
    try {
        const { patientId } = req.params;
        const pool = await getPool();
        const result = await pool.request()
            .input("PatientId", patientId)
            .query("SELECT * FROM dbo.SavedPatients WHERE PatientId = @PatientId ORDER BY CreatedAt DESC");
        res.json({ status: "success", savedPatients: result.recordset });
    } catch (err) {
        console.error("Fetch saved patients error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.post("/api/navabharath/patient/saved-patients", async (req, res) => {
    try {
        const { patientId, guestName, guestAge, guestGender, guestPhone, relationship } = req.body;
        const pool = await getPool();
        await pool.request()
            .input("PatientId", patientId)
            .input("GuestName", guestName)
            .input("GuestAge", guestAge)
            .input("GuestGender", guestGender)
            .input("GuestPhone", guestPhone)
            .input("Relationship", relationship)
            .query(`
                INSERT INTO dbo.SavedPatients (PatientId, GuestName, GuestAge, GuestGender, GuestPhone, Relationship)
                VALUES (@PatientId, @GuestName, @GuestAge, @GuestGender, @GuestPhone, @Relationship)
            `);
        res.json({ status: "success", message: "Patient saved successfully" });
    } catch (err) {
        console.error("Save patient error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// helper: generate PatientId like TB-00001
async function generatePatientId(pool) {
    const result = await pool
        .request()
        .query("SELECT PatientId FROM dbo.Patients");

    let maxId = 0;
    result.recordset.forEach(row => {
        if (row.PatientId && row.PatientId.startsWith('NC-')) {
            const numPart = parseInt(row.PatientId.split('-')[1]);
            if (!isNaN(numPart) && numPart > maxId) maxId = numPart;
        }
    });

    const nextId = maxId + 1;
    return `NC-${String(nextId).padStart(5, "0")}`;
}

// helper: generate 6-digit OTP
function generateOtp() {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    return otp;
}

// helper: generate DoctorId like DR-0001
async function generateDoctorId(pool) {
    const result = await pool
        .request()
        .query("SELECT DoctorId FROM dbo.Doctors");

    let maxId = 0;
    result.recordset.forEach(row => {
        if (row.DoctorId && row.DoctorId.startsWith('DR-')) {
            const numPart = parseInt(row.DoctorId.split('-')[1]);
            if (!isNaN(numPart) && numPart > maxId) maxId = numPart;
        }
    });

    const nextId = maxId + 1;
    return `DR-${String(nextId).padStart(4, "0")}`;
}



// ---------- DB Initialization (Primitive) ----------
async function ensureTables(pool) {
    try {
        await pool.request().query(`
            -- 1. Patients Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Patients')
            BEGIN
                CREATE TABLE dbo.Patients (
                    Id INT IDENTITY(1,1),
                    PatientId VARCHAR(50) PRIMARY KEY,
                    FullName NVARCHAR(100),
                    PhoneNumber VARCHAR(20),
                    Email VARCHAR(100),
                    Age INT,
                    Gender VARCHAR(10),
                    OTP VARCHAR(10),
                    IsVerified BIT DEFAULT 0,
                    ProfileImage NVARCHAR(MAX)
                )
            END

            -- 2. DoctorLogins Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorLogins')
            BEGIN
                CREATE TABLE dbo.DoctorLogins (
                    UserId VARCHAR(50) PRIMARY KEY,
                    Password NVARCHAR(255),
                    IsTempPassword BIT DEFAULT 1,
                    DoctorId VARCHAR(50) NULL,
                    IsActive BIT DEFAULT 1,
                    CreatedAt DATETIME DEFAULT SYSDATETIME(),
                    UpdatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END

            -- 3. Doctors Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Doctors')
            BEGIN
                CREATE TABLE dbo.Doctors (
                    Id INT IDENTITY(1,1),
                    DoctorId VARCHAR(50) PRIMARY KEY,
                    UserId VARCHAR(50),
                    FullName NVARCHAR(100),
                    PhoneNumber VARCHAR(20),
                    Email VARCHAR(100),
                    Specialization NVARCHAR(100),
                    LicenseNumber VARCHAR(50),
                    ClinicName NVARCHAR(100),
                    ClinicAddress NVARCHAR(MAX),
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END

            -- 4. Slots Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Slots')
            BEGIN
                CREATE TABLE dbo.Slots (
                    SlotId INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50),
                    SlotDate DATE,
                    StartTime TIME,
                    EndTime TIME,
                    MaxTokens INT,
                    IsActive BIT DEFAULT 1,
                    BookedTokens INT DEFAULT 0,
                    GeneratedFrom VARCHAR(50) DEFAULT 'System',
                    SessionType VARCHAR(20) DEFAULT 'Morning' -- 'Morning', 'Evening'
                )
            END
            ELSE
            BEGIN
                -- MIGRATION: Add BookedTokens and GeneratedFrom if missing
                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Slots' AND COLUMN_NAME = 'BookedTokens')
                BEGIN
                    EXEC('ALTER TABLE dbo.Slots ADD BookedTokens INT DEFAULT 0');
                END
                
                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Slots' AND COLUMN_NAME = 'GeneratedFrom')
                BEGIN
                    EXEC('ALTER TABLE dbo.Slots ADD GeneratedFrom VARCHAR(50) DEFAULT ''System''');
                END

                -- MIGRATION: Add SessionType
                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Slots' AND COLUMN_NAME = 'SessionType')
                BEGIN
                    EXEC('ALTER TABLE dbo.Slots ADD SessionType VARCHAR(20) DEFAULT ''Morning''');
                    -- Backfill based on time
                    EXEC('UPDATE dbo.Slots SET SessionType = ''Evening'' WHERE CAST(StartTime AS TIME) >= ''14:00:00''');
                    EXEC('UPDATE dbo.Slots SET SessionType = ''Morning'' WHERE CAST(StartTime AS TIME) < ''14:00:00''');
                END
            END

            -- 5. Tokens Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Tokens')
            BEGIN
                CREATE TABLE dbo.Tokens (
                    TokenId INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50),
                    SlotId INT,
                    TokenNumber INT,
                    PatientId VARCHAR(50) NULL,
                    ForSomeoneElse BIT DEFAULT 0,
                    GuestName NVARCHAR(100) NULL,
                    GuestAge INT NULL,
                    GuestGender VARCHAR(10) NULL,
                    GuestPhone VARCHAR(20) NULL,
                    GuestEmail VARCHAR(100) NULL,
                    Relationship VARCHAR(50) NULL,
                    Status VARCHAR(20) DEFAULT 'Booked', -- 'Booked', 'Completed', 'Cancelled', 'InRoom'
                    CreatedAt DATETIME DEFAULT SYSDATETIME(),
                    StartedAt DATETIME NULL,
                    CompletedAt DATETIME NULL
                )
            END
            ELSE
            BEGIN
                 -- Migration for GuestEmail
                 IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tokens' AND COLUMN_NAME = 'GuestEmail')
                 BEGIN
                     EXEC('ALTER TABLE dbo.Tokens ADD GuestEmail VARCHAR(100) NULL');
                 END
                 
                 -- Migration for Timestamps (Analytics)
                 IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tokens' AND COLUMN_NAME = 'StartedAt')
                 BEGIN
                     EXEC('ALTER TABLE dbo.Tokens ADD StartedAt DATETIME NULL');
                 END
                 IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tokens' AND COLUMN_NAME = 'CompletedAt')
                 BEGIN
                     EXEC('ALTER TABLE dbo.Tokens ADD CompletedAt DATETIME NULL');
                 END
            END

            -- 6. Notifications Table (Existing check)
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Notifications')
            BEGIN
                CREATE TABLE dbo.Notifications (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    PatientId VARCHAR(50) NOT NULL,
                    Title NVARCHAR(100),
                    Message NVARCHAR(MAX),
                    Type VARCHAR(20), -- 'success', 'warning', 'info', 'error'
                    IsRead BIT DEFAULT 0,
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END

            -- 7. Doctor Notifications Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorNotifications')
            BEGIN
                CREATE TABLE dbo.DoctorNotifications (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50) NOT NULL,
                    Title NVARCHAR(100),
                    Message NVARCHAR(MAX),
                    Type VARCHAR(20), -- 'success', 'warning', 'info', 'error'
                    IsRead BIT DEFAULT 0,
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END


        `);

        // 🚀 SEPARATE EXECUTION: Doctor Schedule Settings (Critical for Queue Status)
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorScheduleSettings')
            BEGIN
                CREATE TABLE dbo.DoctorScheduleSettings (
                    DoctorId VARCHAR(50) PRIMARY KEY,
                    MorningStart TIME,
                    MorningEnd TIME,
                    EveningStart TIME,
                    EveningEnd TIME,
                    SlotDurationMinutes INT DEFAULT 5,
                    MaxTokensPerSlot INT DEFAULT 1,
                    UpdatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END
            ELSE
            BEGIN
                 -- Migration checks
                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorScheduleSettings' AND COLUMN_NAME = 'MorningStart')
                    EXEC('ALTER TABLE dbo.DoctorScheduleSettings ADD MorningStart TIME, MorningEnd TIME, EveningStart TIME, EveningEnd TIME');

                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorScheduleSettings' AND COLUMN_NAME = 'MaxTokensPerSlot')
                    EXEC('ALTER TABLE dbo.DoctorScheduleSettings ADD MaxTokensPerSlot INT DEFAULT 1');

                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorScheduleSettings' AND COLUMN_NAME = 'SlotDurationMinutes')
                    EXEC('ALTER TABLE dbo.DoctorScheduleSettings ADD SlotDurationMinutes INT DEFAULT 5');
            END
        `);

        // Resume Main Block
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorBreaks')
            BEGIN
                CREATE TABLE dbo.DoctorBreaks (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50),
                    BreakName NVARCHAR(100),
                    BreakDate DATE NULL, -- Ensure this exists
                    StartTime TIME,
                    EndTime TIME,
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END
            ELSE
            BEGIN
                 -- Migration for BreakName
                 IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorBreaks' AND COLUMN_NAME = 'BreakName')
                 BEGIN
                     EXEC('ALTER TABLE dbo.DoctorBreaks ADD BreakName NVARCHAR(100)');
                 END

                 -- Migration: Allow NULL for BreakDate (if it exists and is not null)
                 -- First check if exists, if not add it. If exists, alter it.
                 IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorBreaks' AND COLUMN_NAME = 'BreakDate')
                 BEGIN
                     EXEC('ALTER TABLE dbo.DoctorBreaks ADD BreakDate DATE NULL');
                 END
                 ELSE
                 BEGIN
                     -- Alter to allow NULL
                     EXEC('ALTER TABLE dbo.DoctorBreaks ALTER COLUMN BreakDate DATE NULL');
                 END
            END

            -- 10. Doctor Holidays Table
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorHolidays')
            BEGIN
                CREATE TABLE dbo.DoctorHolidays (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50),
                    HolidayName NVARCHAR(100),
                    HolidayDate DATE,
                    Reason NVARCHAR(MAX),
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END
            ELSE
            BEGIN
                -- MIGRATION: Ensure 'Id' exists. 
                -- If Id is missing but table exists, it might have another identity column conflict.
                -- Best fix: Recreate table.
                IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DoctorHolidays' AND COLUMN_NAME = 'Id')
                BEGIN
                    DROP TABLE dbo.DoctorHolidays;
                    CREATE TABLE dbo.DoctorHolidays (
                        Id INT IDENTITY(1,1) PRIMARY KEY,
                        DoctorId VARCHAR(50),
                        HolidayName NVARCHAR(100),
                        HolidayDate DATE,
                        Reason NVARCHAR(MAX),
                        CreatedAt DATETIME DEFAULT SYSDATETIME()
                    );
                END
            END

            -- 11. Doctor Date Schedules (Overrides)
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'DoctorDateSchedules')
            BEGIN
                CREATE TABLE dbo.DoctorDateSchedules (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50) NOT NULL,
                    ScheduleDate DATE NOT NULL,
                    MorningStart TIME NULL,
                    MorningEnd TIME NULL,
                    EveningStart TIME NULL,
                    EveningEnd TIME NULL,
                    SlotDurationMinutes INT DEFAULT 5,
                    MaxTokensPerSlot INT DEFAULT 1,
                    CreatedAt DATETIME DEFAULT SYSDATETIME(),
                    UpdatedAt DATETIME DEFAULT SYSDATETIME(),
                    CONSTRAINT UQ_Doctor_Date UNIQUE (DoctorId, ScheduleDate)
                )
            END

            -- 12. Saved Patients (For "Booking for Someone Else")
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'SavedPatients')
            BEGIN
                CREATE TABLE dbo.SavedPatients (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    PatientId VARCHAR(50) NOT NULL,
                    GuestName NVARCHAR(100),
                    GuestAge INT,
                    GuestGender VARCHAR(10),
                    GuestPhone VARCHAR(20),
                    Relationship VARCHAR(50),
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END

            -- =======================================================
            -- 🚀 PERFORMANCE OPTIMIZATION: INDEXES (Time Complexity)
            -- =======================================================

            -- 1. Index for Tokens (Queue Status & Doctor Schedule)
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Tokens_Doctor_Slot_Status')
            BEGIN
                CREATE NONCLUSTERED INDEX IX_Tokens_Doctor_Slot_Status ON dbo.Tokens(DoctorId, SlotId, Status);
            END

            -- 2. Index for Slots (Slot Generation & Lookup)
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Slots_Doctor_Date')
            BEGIN
                CREATE NONCLUSTERED INDEX IX_Slots_Doctor_Date ON dbo.Slots(DoctorId, SlotDate);
            END

            -- 3. Index for Patients (Login & Lookup)
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Patients_PhoneNumber')
            BEGIN
                CREATE INDEX IX_Patients_PhoneNumber ON dbo.Patients(PhoneNumber);
            END

            -- 4. Index for Notifications (Patient Fetch)
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Notifications_Patient')
            BEGIN
                CREATE INDEX IX_Notifications_Patient ON dbo.Notifications(PatientId);
            END

            -- CLEANUP: Remove Dummy Slots (Midnight) & Dependent Tokens
            -- Doing this in one batch should work, but splitting for safety if batch fails
            -- 13. Slot Generation Log
            IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'SlotGenerationLog')
            BEGIN
                CREATE TABLE dbo.SlotGenerationLog (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    DoctorId VARCHAR(50),
                    SlotDate DATE,
                    ActionType VARCHAR(50),
                    GeneratedBy VARCHAR(50),
                    CreatedAt DATETIME DEFAULT SYSDATETIME()
                )
            END
        `);

        // ==========================================
        // 🚀 Stored Procedures
        // ==========================================

        // GenerateDailySlots (Enhanced)
        try {
            await pool.request().query(`
            CREATE OR ALTER PROCEDURE dbo.GenerateDailySlots
                @DoctorId VARCHAR(50),
                @SlotDate DATE,
                @ForceRegenerate BIT = 0
            AS
            BEGIN
                SET NOCOUNT ON;

                -- 1. Holiday Check
                IF EXISTS (SELECT 1 FROM dbo.DoctorHolidays WHERE DoctorId = @DoctorId AND HolidayDate = @SlotDate)
                BEGIN
                    -- Delete only unbooked slots
                    DELETE FROM dbo.Slots 
                    WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate AND BookedTokens = 0;
                    
                    -- Deactivate others
                    UPDATE dbo.Slots SET IsActive = 0 
                    WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate;
                    
                    RETURN;
                END
                
                -- 2. Clean existing if forced
                IF @ForceRegenerate = 1
                BEGIN
                    DELETE FROM dbo.Slots 
                    WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate AND BookedTokens = 0;
                END
                
                -- Check if slots exist now
                IF EXISTS (SELECT 1 FROM dbo.Slots WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate) 
                   RETURN;

                -- 3. Get Settings
                DECLARE @MS TIME, @ME TIME, @ES TIME, @EE TIME, @Dur INT, @MaxT INT;
                DECLARE @Source VARCHAR(50) = 'Default';

                -- Try Override
                SELECT TOP 1 
                    @MS = MorningStart, @ME = MorningEnd, 
                    @ES = EveningStart, @EE = EveningEnd,
                    @Dur = SlotDurationMinutes, @MaxT = MaxTokensPerSlot, 
                    @Source = 'Override'
                FROM dbo.DoctorDateSchedules
                WHERE DoctorId = @DoctorId AND ScheduleDate = @SlotDate;

                -- Fallback to Default
                IF @MS IS NULL
                BEGIN
                    SET @Source = 'Default';
                    SELECT TOP 1
                        @MS = MorningStart, @ME = MorningEnd, 
                        @ES = EveningStart, @EE = EveningEnd,
                        @Dur = SlotDurationMinutes, @MaxT = MaxTokensPerSlot
                    FROM dbo.DoctorScheduleSettings
                    WHERE DoctorId = @DoctorId;
                END

                IF @MS IS NULL RETURN; -- No schedule found

                SET @Dur = COALESCE(@Dur, 5);
                SET @MaxT = COALESCE(@MaxT, 1);

                -- 4. Generate Slots (Morning)
                -- Using explicit Loop instead of CTE for safety/simplicity with TIME types
                DECLARE @Curr TIME = @MS;
                
                WHILE @Curr < @ME
                BEGIN
                    DECLARE @Next TIME = DATEADD(minute, @Dur, @Curr);
                    IF @Next > @ME BREAK;

                    IF NOT EXISTS (SELECT 1 FROM dbo.Slots WHERE DoctorId=@DoctorId AND SlotDate=@SlotDate AND StartTime=@Curr)
                    BEGIN
                        INSERT INTO dbo.Slots (DoctorId, SlotDate, StartTime, EndTime, MaxTokens, BookedTokens, IsActive, GeneratedFrom, SessionType)
                        VALUES (@DoctorId, @SlotDate, @Curr, @Next, @MaxT, 0, 1, @Source, 'Morning');
                    END
                    
                    SET @Curr = @Next;
                END

                -- 5. Generate Slots (Evening)
                SET @Curr = @ES;
                WHILE @Curr < @EE
                BEGIN
                    DECLARE @NextE TIME = DATEADD(minute, @Dur, @Curr);
                    IF @NextE > @EE BREAK;

                    IF NOT EXISTS (SELECT 1 FROM dbo.Slots WHERE DoctorId=@DoctorId AND SlotDate=@SlotDate AND StartTime=@Curr)
                    BEGIN
                        INSERT INTO dbo.Slots (DoctorId, SlotDate, StartTime, EndTime, MaxTokens, BookedTokens, IsActive, GeneratedFrom, SessionType)
                        VALUES (@DoctorId, @SlotDate, @Curr, @NextE, @MaxT, 0, 1, @Source, 'Evening');
                    END
                    
                    SET @Curr = @NextE;
                END

                -- Log generation
                -- INSERT INTO dbo.SlotGenerationLog (DoctorId, SlotDate, ActionType, GeneratedBy)
                -- VALUES (@DoctorId, @SlotDate, @Source, 'System'); 
            END
        `);
        } catch (spError) {
            console.error("Failed to create GenerateDailySlots SP (safe to ignore if first run):", spError.message);
        }

        // 1. Delete ALL Tokens (Reset)
        // const delTokens = await pool.request().query("DELETE FROM dbo.Tokens");


        // 2. Delete ALL Slots (Reset)
        // const delSlots = await pool.request().query("DELETE FROM dbo.Slots");



    } catch (e) {
        console.error("DB Init Error:", e.message);
    }
}

// --- Helper: Generate Doctor Slots (Wrapper for Stored Procedure) ---
async function generateDoctorSlots(pool, doctorId, date) {
    try {
        // Fix: Extract time in UTC to avoid timezone conversion issues
        const getTimeString = (timeValue) => {
            if (!timeValue) return null;
            // If it's already a simple time string (e.g., "09:00"), return as is
            if (typeof timeValue === 'string' && timeValue.match(/^\d{2}:\d{2}$/)) {
                return timeValue;
            }
            const d = new Date(timeValue);
            const hours = String(d.getUTCHours()).padStart(2, '0');
            const minutes = String(d.getUTCMinutes()).padStart(2, '0');
            return `${hours}:${minutes}`;
        };

        // PRIORITY 1: Check for date-specific schedule override
        const dateOverrideResult = await pool.request()
            .input('DoctorId', doctorId)
            .input('ScheduleDate', date)
            .query('SELECT * FROM dbo.DoctorDateSchedules WHERE DoctorId = @DoctorId AND ScheduleDate = @ScheduleDate');

        let morningStart, morningEnd, eveningStart, eveningEnd, slotDuration, maxTokens;

        if (dateOverrideResult.recordset.length > 0) {
            // Use date-specific override
            const override = dateOverrideResult.recordset[0];
            morningStart = getTimeString(override.MorningStart);
            morningEnd = getTimeString(override.MorningEnd);
            eveningStart = getTimeString(override.EveningStart);
            eveningEnd = getTimeString(override.EveningEnd);
            slotDuration = override.SlotDurationMinutes || 5;
            maxTokens = override.MaxTokensPerSlot || 1;

        } else {

            // PRIORITY 2: Check for Default Schedule Settings (dbo.DoctorScheduleSettings)
            // This is where updates from "Clinic Hours" are stored.
            const settingsResult = await pool.request()
                .input('DoctorId', doctorId)
                .query('SELECT MorningStart, MorningEnd, EveningStart, EveningEnd, SlotDurationMinutes, MaxTokensPerSlot FROM dbo.DoctorScheduleSettings WHERE DoctorId = @DoctorId');

            if (settingsResult.recordset.length > 0) {
                const settings = settingsResult.recordset[0];
                morningStart = getTimeString(settings.MorningStart);
                morningEnd = getTimeString(settings.MorningEnd);
                eveningStart = getTimeString(settings.EveningStart);
                eveningEnd = getTimeString(settings.EveningEnd);
                slotDuration = settings.SlotDurationMinutes || 5;
                maxTokens = settings.MaxTokensPerSlot || 1;
            } else {
                // PRIORITY 3: Fall back to initial registration data (dbo.Doctors)
                const docRes = await pool.request()
                    .input('DoctorId', doctorId)
                    .query('SELECT MorningSessionStart, MorningSessionEnd, EveningSessionStart, EveningSessionEnd, SlotDurationMinutes FROM dbo.Doctors WHERE DoctorId = @DoctorId');

                if (docRes.recordset.length > 0) {
                    const settings = docRes.recordset[0];
                    morningStart = getTimeString(settings.MorningSessionStart);
                    morningEnd = getTimeString(settings.MorningSessionEnd);
                    eveningStart = getTimeString(settings.EveningSessionStart);
                    eveningEnd = getTimeString(settings.EveningSessionEnd);
                    slotDuration = settings.SlotDurationMinutes || 5;
                    maxTokens = 1;
                }
            }
        }

        // ----------------------------------------------------
        // FIX: Deactivate ALL unbooked slots for this date before regenerating.
        // This ensures that if the schedule shrinks (e.g., 9-1 -> 11-1), 
        // the old slots (9-11) are removed/deactivated.
        // We preserve 'Booked' slots to avoid data loss.
        // ----------------------------------------------------
        if (morningStart || eveningStart) { // Only if we have a valid schedule to apply
            await pool.request()
                .input('DoctorId', doctorId)
                .input('SlotDate', date)
                .query(`
                    UPDATE dbo.Slots 
                    SET IsActive = 0 
                    WHERE DoctorId = @DoctorId 
                    AND SlotDate = @SlotDate 
                    AND SlotId NOT IN (SELECT SlotId FROM dbo.Tokens WHERE Status IN ('Booked', 'Pending', 'Waiting', 'InRoom'))
                `);
        }
        // ----------------------------------------------------

        // Helper function to generate time slots
        function generateTimeSlots(startTime, endTime, durationMinutes) {
            if (!startTime || !endTime) return [];

            const slots = [];
            const start = new Date(`1970-01-01T${startTime}`);
            const end = new Date(`1970-01-01T${endTime}`);

            let current = new Date(start);
            while (current < end) {
                const slotStart = current.toTimeString().slice(0, 5);
                current.setMinutes(current.getMinutes() + durationMinutes);
                const slotEnd = current.toTimeString().slice(0, 5);

                if (current <= end) {
                    slots.push({ start: slotStart, end: slotEnd });
                }
            }
            return slots;
        }

        const slotsToCreate = [];

        // Morning slots
        if (morningStart && morningEnd) {
            const morningSlots = generateTimeSlots(morningStart, morningEnd, slotDuration);
            morningSlots.forEach(s => s.session = 'Morning');
            slotsToCreate.push(...morningSlots);
        }

        // Evening slots
        if (eveningStart && eveningEnd) {
            const eveningSlots = generateTimeSlots(eveningStart, eveningEnd, slotDuration);
            eveningSlots.forEach(s => s.session = 'Evening');
            slotsToCreate.push(...eveningSlots);
        }

        // 🚀 OPTIMIZATION START: Bulk Slot Generation (2026-01-12)
        // Previous logic looped through each slot and did IF EXISTS... which is slow.
        // New logic: Fetch existing slots for the day ONCE, then filter what to Create/Update.

        // Insert slots into database
        // 1. Fetch Existing Slots for this day
        const existingSlotsRes = await pool.request()
            .input('Did', doctorId)
            .input('Date', date)
            .query("SELECT SlotId, StartTime, IsActive, MaxTokens FROM dbo.Slots WHERE DoctorId = @Did AND SlotDate = @Date");

        const existingMap = new Map();
        existingSlotsRes.recordset.forEach(row => {
            // Key: HH:MM
            let timeKey = "";
            if (row.StartTime instanceof Date) timeKey = row.StartTime.toISOString().split('T')[1].substring(0, 5);
            else timeKey = String(row.StartTime).substring(0, 5);

            existingMap.set(timeKey, row);
        });

        const toInsert = [];
        const toUpdate = [];

        for (const slot of slotsToCreate) {
            const existing = existingMap.get(slot.start);
            if (existing) {
                // Check if update is needed (Active status or MaxTokens changed)
                if (existing.IsActive === false || existing.MaxTokens !== maxTokens) {
                    toUpdate.push({ ...existing, MaxTokens: maxTokens }); // Activates and updates capacity
                }
            } else {
                // New Slot
                toInsert.push(slot);
            }
        }

        // 2. Perform Bulk Operations using Promise.all
        const operations = [];

        // A) Updates (Re-activating slots)
        if (toUpdate.length > 0) {
            // Since SQL doesn't support JSON directly easily without parsing, we loop updates
            // BUT: Updates are usually few (only on re-enabling). 
            // Optimization: If many updates, we can use a single padded query, but loop is fine if count < 50.
            for (const up of toUpdate) {
                operations.push(
                    pool.request()
                        .input('Sid', up.SlotId)
                        .input('Tok', up.MaxTokens)
                        .query("UPDATE dbo.Slots SET IsActive = 1, MaxTokens = @Tok WHERE SlotId = @Sid")
                );
            }
        }

        // B) Inserts (New Slots)
        if (toInsert.length > 0) {
            // Max 1000 rows per INSERT usually
            // We construct a large INSERT statement
            const chunkSize = 50;
            for (let i = 0; i < toInsert.length; i += chunkSize) {
                const chunk = toInsert.slice(i, i + chunkSize);
                let values = [];
                const req = pool.request();

                // Bind params
                req.input('Did', doctorId);
                req.input('Date', date);
                req.input('Max', maxTokens);

                chunk.forEach((s, idx) => {
                    req.input(`ST${idx}`, s.start);
                    req.input(`ET${idx}`, s.end);
                    req.input(`Sess${idx}`, s.session || 'Morning');
                    values.push(`(@Did, @Date, @ST${idx}, @ET${idx}, @Max, 1, 0, 'Auto', @Sess${idx})`);
                });

                const query = `INSERT INTO dbo.Slots (DoctorId, SlotDate, StartTime, EndTime, MaxTokens, IsActive, BookedTokens, GeneratedFrom, SessionType) VALUES ${values.join(',')}`;
                operations.push(req.query(query));
            }
        }

        await Promise.all(operations);
        // 🚀 OPTIMIZATION END

    } catch (e) {
        console.error("Error generating slots:", e);
    }
}

// --- Schedule Management APIs ---

// 1. Clinic Hours (Dual Shift)
// 1. Clinic Hours (Dual Shift) - Managed via Settings APIs below
// 1. Get Settings (Default or Specific)
app.get("/api/navabharath/doctor/schedule/settings", async (req, res) => {
    try {
        const { doctorId, date } = req.query;
        if (!doctorId) return res.status(400).json({ status: "error", message: "Missing doctorId" });

        const pool = await getPool();
        let settings = null;
        let isOverride = false;

        if (date) {
            const dateRes = await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .query("SELECT * FROM dbo.DoctorDateSchedules WHERE DoctorId = @Did AND ScheduleDate = @Date");

            if (dateRes.recordset.length > 0) {
                settings = dateRes.recordset[0];
                isOverride = true;
            }
        }

        // Fallback to default
        if (!settings) {
            const defRes = await pool.request()
                .input("Did", doctorId)
                .query("SELECT * FROM dbo.DoctorScheduleSettings WHERE DoctorId = @Did");
            settings = defRes.recordset[0] || {};
        }

        res.json({ status: "success", settings, isOverride });
    } catch (e) {
        console.error("Get settings error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});



// 2. Breaks (Generic & Date Specific)
app.post("/api/navabharath/doctor/schedule/breaks", async (req, res) => {
    try {
        const { doctorId, breakDate, startTime, endTime } = req.body;

        const pool = await getPool();

        if (!doctorId || !startTime || !endTime) {
            return res.status(400).json({ status: "error", message: "Missing break details" });
        }

        // Logic to notify affected patients
        const notifyAffectedPatients = async (dateConditionSql, timeStart, timeEnd) => {
            // Find tokens that overlap with this break
            // Note: We check if Slot StartTime is roughly within the break range
            // Slots: StartTime >= BreakStart AND StartTime < BreakEnd

            const affectedTokens = await pool.request()
                .input("Did", doctorId)
                .input("Start", timeStart)
                .input("End", timeEnd)
                .input("Date", breakDate || null) // Only used if date specific
                .query(`
                    SELECT t.PatientId, t.TokenNumber, s.SlotDate, s.StartTime, p.PushToken
                    FROM dbo.Tokens t
                    JOIN dbo.Slots s ON t.SlotId = s.SlotId
                    LEFT JOIN dbo.Patients p ON t.PatientId = p.PatientId
                    WHERE t.DoctorId = @Did
                    AND t.Status IN ('Booked', 'Pending', 'Waiting') -- active tokens
                    ${dateConditionSql} 
                    AND s.StartTime >= @Start AND s.StartTime < @End
                `);



            if (affectedTokens.recordset.length > 0) {
                // Insert notifications for patients
                for (const token of affectedTokens.recordset) {
                    if (!token.PatientId) {

                        continue;
                    }

                    const dateStr = token.SlotDate.toISOString().split('T')[0];
                    let timeStr = "00:00";
                    if (token.StartTime) {
                        if (token.StartTime instanceof Date) {
                            timeStr = token.StartTime.toISOString().split('T')[1].substring(0, 5);
                        } else if (typeof token.StartTime === 'string') {
                            timeStr = token.StartTime.substring(0, 5);
                        }
                    }

                    const msg = `Important: Doctor has added a break on ${dateStr} from ${timeStart} to ${timeEnd}. Your token #${token.TokenNumber} at ${timeStr} may be affected. Please contact clinic.`;



                    await pool.request()
                        .input("Pid", token.PatientId)
                        .input("Title", "Appointment Schedule Change")
                        .input("Message", msg)
                        .input("Type", "warning")
                        .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                    if (token.PushToken) {
                        await sendPushNotification(token.PushToken, "Schedule Change ⚠️", msg, { type: "break", date: dateStr });
                    }
                }

                return affectedTokens.recordset.length;
            }
            return 0;
        };

        let affectedCount = 0;

        if (breakDate) {
            // Date Specific: Deactivate slots
            await pool.request()
                .input("DoctorId", doctorId)
                .input("Date", breakDate)
                .input("Start", startTime)
                .input("End", endTime)
                .query(`
                    UPDATE dbo.Slots 
                    SET IsActive = 0 
                    WHERE DoctorId = @DoctorId AND SlotDate = @Date 
                    AND StartTime >= @Start AND StartTime < @End
                        `);

            // Notify
            affectedCount = await notifyAffectedPatients("AND s.SlotDate = @Date", startTime, endTime);

            // Notify Doctor
            await pool.request()
                .input("Did", doctorId)
                .input("Title", "Break Added")
                .input("Message", `Break added for ${breakDate} (${startTime}-${endTime}). ${affectedCount} patient(s) notified of conflict.`)
                .input("Type", "info")
                .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@Did, @Title, @Message, @Type)");

            res.json({ status: "success", message: "Break applied for date" });
        } else {
            // Generic: Save to DoctorBreaks
            await pool.request()
                .input("DoctorId", doctorId)
                .input("Start", startTime)
                .input("End", endTime)
                .input("Name", "Break")
                .query("INSERT INTO dbo.DoctorBreaks (DoctorId, StartTime, EndTime, BreakName) VALUES (@DoctorId, @Start, @End, @Name)");

            // Update today's slots if needed
            const today = new Date().toISOString().split('T')[0];
            await generateDoctorSlots(pool, doctorId, today);

            // Notify generic (Check upcoming 30 days for conflicts? Or just Today?)
            // Let's check Today and future dates generally
            affectedCount = await notifyAffectedPatients("AND s.SlotDate >= CAST(SYSDATETIME() AS DATE)", startTime, endTime);

            // Notify Doctor
            await pool.request()
                .input("Did", doctorId)
                .input("Title", "Recurring Break Added")
                .input("Message", `Recurring break added (${startTime}-${endTime}). ${affectedCount} upcoming patient(s) notified of conflict.`)
                .input("Type", "info")
                .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@Did, @Title, @Message, @Type)");

            res.json({ status: "success", message: "Recurring break added" });
        }
    } catch (e) {
        console.error("Breaks error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// 3. Holiday (Multi-day support)
app.post("/api/navabharath/doctor/schedule/holiday", async (req, res) => {
    try {
        const { doctorId, holidayDate, fromDate, toDate, reason } = req.body;
        const pool = await getPool();

        // Support both single date (holidayDate) and range (fromDate/toDate)
        const startDate = fromDate || holidayDate;
        const endDate = toDate || holidayDate;

        if (!startDate || !doctorId) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        // Generate array of dates between startDate and endDate
        const dates = [];
        const current = new Date(startDate);
        const end = new Date(endDate);

        while (current <= end) {
            dates.push(current.toISOString().split('T')[0]);
            current.setDate(current.getDate() + 1);
        }



        const createdIds = [];
        let totalTokensCancelled = 0;

        // Process each date in the range
        for (const dateStr of dates) {
            // Check if holiday already exists for this date
            const check = await pool.request()
                .input("Did", doctorId)
                .input("Date", dateStr)
                .query("SELECT Id FROM dbo.DoctorHolidays WHERE DoctorId = @Did AND HolidayDate = @Date");

            if (check.recordset.length > 0) {

                continue;
            }

            // Insert holiday record
            const result = await pool.request()
                .input("DoctorId", doctorId)
                .input("Date", dateStr)
                .input("Reason", reason)
                .query("INSERT INTO dbo.DoctorHolidays (DoctorId, HolidayDate, Reason) OUTPUT INSERTED.Id VALUES (@DoctorId, @Date, @Reason)");

            const newId = result.recordset[0].Id;
            createdIds.push(newId);

            // Deactivate slots for this date
            await pool.request()
                .input("DoctorId", doctorId)
                .input("Date", dateStr)
                .query("UPDATE dbo.Slots SET IsActive = 0 WHERE DoctorId = @DoctorId AND CAST(SlotDate AS DATE) = CAST(@Date AS DATE)");

            // CANCEL ALL TOKENS for this date
            await pool.request()
                .input("Did", doctorId)
                .input("Date", dateStr)
                .query(`
                    UPDATE t
                    SET t.Status = 'Cancelled'
                    FROM dbo.Tokens t
                    JOIN dbo.Slots s ON t.SlotId = s.SlotId
                    WHERE t.DoctorId = @Did 
                    AND CAST(s.SlotDate AS DATE) = CAST(@Date AS DATE)
                    AND t.Status IN ('Booked', 'Pending', 'Waiting', 'InRoom')
                `);

            // Notify affected patients for this date
            const affectedTokens = await pool.request()
                .input("Did", doctorId)
                .input("Date", dateStr)
                .query(`
                    SELECT t.PatientId, t.TokenNumber, p.PushToken
                    FROM dbo.Tokens t
                    JOIN dbo.Slots s ON t.SlotId = s.SlotId
                    LEFT JOIN dbo.Patients p ON t.PatientId = p.PatientId
                    WHERE t.DoctorId = @Did 
                    AND CAST(s.SlotDate AS DATE) = CAST(@Date AS DATE)
                    AND t.Status = 'Cancelled'
                `);

            const count = affectedTokens.recordset.length;
            totalTokensCancelled += count;

            if (count > 0) {
                for (const token of affectedTokens.recordset) {
                    if (!token.PatientId) continue;

                    const msg = `Your appointment (Token #${token.TokenNumber}) on ${dateStr} has been cancelled as the clinic is closed (${reason}).`;

                    await pool.request()
                        .input("Pid", token.PatientId)
                        .input("Title", "Clinic Holiday Alert")
                        .input("Message", msg)
                        .input("Type", "error")
                        .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                    if (token.PushToken) {
                        await sendPushNotification(token.PushToken, "Clinic Closed 🚫", msg, { type: "holiday", date: dateStr });
                    }
                }
            }
        }

        // Notify doctor
        await pool.request()
            .input("Did", doctorId)
            .input("Title", "Holiday Marked")
            .input("Message", `Holiday set for ${dates.length} day(s). ${totalTokensCancelled} patient(s) notified.`)
            .input("Type", "success")
            .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@Did, @Title, @Message, @Type)");

        res.json({
            status: "success",
            message: `${dates.length} day(s) marked as holiday`,
            ids: createdIds,
            datesMarked: dates
        });

    } catch (e) {
        console.error("Holiday error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// Get Holidays for a Doctor
app.get("/api/navabharath/doctor/schedule/holidays", async (req, res) => {
    try {
        const { doctorId } = req.query;
        if (!doctorId) {
            return res.status(400).json({ status: "error", message: "Missing doctorId" });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input("DoctorId", doctorId)
            .query("SELECT Id, HolidayDate, Reason FROM dbo.DoctorHolidays WHERE DoctorId = @DoctorId ORDER BY HolidayDate DESC");

        res.json({ status: "success", holidays: result.recordset });
    } catch (e) {
        console.error("Get holidays error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// Delete Holiday
app.delete("/api/navabharath/doctor/schedule/holiday/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await getPool();

        // 1. Get Holiday Details BEFORE deletion (to know the date)
        const check = await pool.request()
            .input("Id", id)
            .query("SELECT DoctorId, HolidayDate FROM dbo.DoctorHolidays WHERE Id = @Id");

        if (check.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Holiday not found" });
        }

        const { DoctorId, HolidayDate } = check.recordset[0];

        // Format the date properly for SQL comparison
        // Handle timezone - HolidayDate might be in UTC
        let dateStr;
        if (HolidayDate instanceof Date) {
            // Add 12 hours to handle timezone shift
            const safeDate = new Date(HolidayDate.getTime() + 12 * 60 * 60 * 1000);
            dateStr = safeDate.toISOString().split('T')[0];
        } else {
            // If it's already a string, extract date part
            dateStr = String(HolidayDate).split('T')[0];
        }



        // 2. Delete the Holiday
        await pool.request()
            .input("Id", id)
            .query("DELETE FROM dbo.DoctorHolidays WHERE Id = @Id");

        // 3. REACTIVATE SLOTS for that date
        const updateResult = await pool.request()
            .input("DoctorId", DoctorId)
            .input("Date", dateStr)
            .query("UPDATE dbo.Slots SET IsActive = 1 WHERE DoctorId = @DoctorId AND CAST(SlotDate AS DATE) = CAST(@Date AS DATE)");



        res.json({ status: "success", message: "Holiday deleted and slots restored" });

    } catch (e) {
        console.error("Delete holiday error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// Batch Delete Holidays (For large ranges)
app.post("/api/navabharath/doctor/schedule/holiday/batch-delete", async (req, res) => {
    try {
        const { ids } = req.body; // Expecting array of IDs
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ status: "error", message: "No IDs provided" });
        }

        const pool = await getPool();

        // 1. Fetch dates/doctors involved to restore slots later
        // Constructing a safe IN clause is tricky with generic drivers without Table Valued params
        // So we will chunk or loop if needed. But for 4000 items, we can pass a comma separated string if valid.
        // Or simply delete and use the IDs to find what dates we just deleted? No, we need dates before delete.

        // Strategy: Get all holidays for these IDs. 
        // Note: mssql driver supports Table-Valued Parameters (TVP) but requires setup.
        // Simplest: Pass CSV string to IN clause (dynamically constructed safely)

        // Safety: ensure all are numbers
        const safeIds = ids.map(id => parseInt(id)).filter(id => !isNaN(id));
        if (safeIds.length === 0) return res.json({ status: "success", message: "No valid IDs" });

        // Chunking for SQL limits (2100 params limit usually)
        const chunkSize = 1000;
        let totalRestored = 0;

        for (let i = 0; i < safeIds.length; i += chunkSize) {
            const chunk = safeIds.slice(i, i + chunkSize);
            const idList = chunk.join(',');

            // Get Dates & Doctor
            const dateRes = await pool.request()
                .query(`SELECT DISTINCT DoctorId, HolidayDate FROM dbo.DoctorHolidays WHERE Id IN (${idList})`);

            if (dateRes.recordset.length > 0) {
                // Delete
                await pool.request().query(`DELETE FROM dbo.DoctorHolidays WHERE Id IN (${idList})`);

                // Restore slots for each unique date found
                // Optimize: Group by DoctorId
                const updates = dateRes.recordset;
                for (const row of updates) {
                    const { DoctorId, HolidayDate } = row;
                    let dateStr;
                    if (HolidayDate instanceof Date) {
                        const safeDate = new Date(HolidayDate.getTime() + 12 * 60 * 60 * 1000); // 12h buffer
                        dateStr = safeDate.toISOString().split('T')[0];
                    } else {
                        dateStr = String(HolidayDate).split('T')[0];
                    }

                    await pool.request()
                        .input("Did", DoctorId)
                        .input("Date", dateStr)
                        .query("UPDATE dbo.Slots SET IsActive = 1 WHERE DoctorId = @Did AND SlotDate = @Date");
                }
                totalRestored += updates.length;
            }
        }

        res.json({ status: "success", message: "Batch delete successful", restoredDates: totalRestored });

    } catch (e) {
        console.error("Batch delete error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// 4. Schedule Settings (Default or Date Specific)
app.post("/api/navabharath/doctor/schedule/settings", async (req, res) => {
    try {
        const { doctorId, morningStart, morningEnd, eveningStart, eveningEnd, slotDurationMin, tokensPerSlot, date } = req.body;

        if (!doctorId) {
            return res.status(400).json({ status: "error", message: "Doctor ID is required" });
        }

        const pool = await getPool();
        const duration = slotDurationMin || 5;
        const maxTokens = tokensPerSlot || 1;

        if (date) {
            // --- DATE SPECIFIC OVERRIDE ---
            // Check if exists
            const check = await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .query("SELECT Id FROM dbo.DoctorDateSchedules WHERE DoctorId = @Did AND ScheduleDate = @Date");

            if (check.recordset.length > 0) {
                // Update
                await pool.request()
                    .input("Did", doctorId)
                    .input("Date", date)
                    .input("MS", morningStart)
                    .input("ME", morningEnd)
                    .input("ES", eveningStart)
                    .input("EE", eveningEnd)
                    .input("Max", maxTokens)
                    .query(`
                        UPDATE dbo.DoctorDateSchedules
                        SET MorningStart = @MS, MorningEnd = @ME, EveningStart = @ES, EveningEnd = @EE, MaxTokensPerSlot = @Max, UpdatedAt = SYSDATETIME()
                        WHERE DoctorId = @Did AND ScheduleDate = @Date
                    `);
            } else {
                // Insert
                await pool.request()
                    .input("Did", doctorId)
                    .input("Date", date)
                    .input("MS", morningStart)
                    .input("ME", morningEnd)
                    .input("ES", eveningStart)
                    .input("EE", eveningEnd)
                    .input("Max", maxTokens)
                    .query(`
                        INSERT INTO dbo.DoctorDateSchedules (DoctorId, ScheduleDate, MorningStart, MorningEnd, EveningStart, EveningEnd, MaxTokensPerSlot)
                        VALUES (@Did, @Date, @MS, @ME, @ES, @EE, @Max)
                    `);
            }

            // Regenerate slots ONLY for this date
            await generateDoctorSlots(pool, doctorId, date);

            res.json({ status: "success", message: "Schedule updated for date" });

        } else {
            // --- DEFAULT SETTINGS ---
            // Check if exists
            const check = await pool.request()
                .input("Did", doctorId)
                .query("SELECT DoctorId FROM dbo.DoctorScheduleSettings WHERE DoctorId = @Did");

            if (check.recordset.length > 0) {
                // Update
                await pool.request()
                    .input("Did", doctorId)
                    .input("MS", morningStart)
                    .input("ME", morningEnd)
                    .input("ES", eveningStart)
                    .input("EE", eveningEnd)
                    .input("Max", maxTokens)
                    .input("Dur", duration)
                    .query(`
                        UPDATE dbo.DoctorScheduleSettings
                        SET MorningStart = @MS, MorningEnd = @ME, EveningStart = @ES, EveningEnd = @EE, MaxTokensPerSlot = @Max, SlotDurationMinutes = @Dur, UpdatedAt = SYSDATETIME()
                        WHERE DoctorId = @Did
                    `);
            } else {
                // Insert
                await pool.request()
                    .input("Did", doctorId)
                    .input("MS", morningStart)
                    .input("ME", morningEnd)
                    .input("ES", eveningStart)
                    .input("EE", eveningEnd)
                    .input("Max", maxTokens)
                    .input("Dur", duration)
                    .query(`
                        INSERT INTO dbo.DoctorScheduleSettings (DoctorId, MorningStart, MorningEnd, EveningStart, EveningEnd, MaxTokensPerSlot, SlotDurationMinutes)
                        VALUES (@Did, @MS, @ME, @ES, @EE, @Max, @Dur)
                    `);
            }

            // Regenerate slots for next 30 days
            const today = new Date();
            for (let i = 0; i < 30; i++) {
                const d = new Date(today);
                d.setDate(today.getDate() + i);
                const dateStr = d.toISOString().split('T')[0];
                await generateDoctorSlots(pool, doctorId, dateStr);
            }

            res.json({ status: "success", message: "Default schedule updated" });
        }

    } catch (e) {
        console.error("Schedule settings error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// 5. Override (Legacy/Manual Block Override)
app.post("/api/navabharath/doctor/schedule/override", async (req, res) => {
    try {
        const { doctorId, date, morningStart, morningEnd, eveningStart, eveningEnd, type } = req.body;
        const pool = await getPool();

        if (type === 'Emergency') {
            // --- EMERGENCY MODE: BLACKOUT / CANCELLATION ---
            // The input times represent the UNAVAILABLE period.
            // Action: Cancel tokens in this range AND Deactivate slots.

            const ranges = [];
            if (morningStart && morningEnd) ranges.push({ start: morningStart, end: morningEnd });
            if (eveningStart && eveningEnd) ranges.push({ start: eveningStart, end: eveningEnd });

            for (const range of ranges) {
                // 1. Cancel Tokens in Range
                await pool.request()
                    .input("Did", doctorId)
                    .input("Date", date)
                    .input("Start", range.start) // HH:mm
                    .input("End", range.end)     // HH:mm
                    .query(`
                        UPDATE T
                        SET T.Status = 'Cancelled'
                        FROM dbo.Tokens T
                        JOIN dbo.Slots S ON T.SlotId = S.SlotId
                        WHERE T.DoctorId = @Did 
                          AND S.SlotDate = @Date
                          AND T.Status NOT IN ('Cancelled', 'Completed')
                          AND CAST(S.StartTime AS TIME) >= CAST(@Start AS TIME)
                          AND CAST(S.StartTime AS TIME) < CAST(@End AS TIME)
                    `);

                // 2. Deactivate Slots in Range
                await pool.request()
                    .input("Did", doctorId)
                    .input("Date", date)
                    .input("Start", range.start)
                    .input("End", range.end)
                    .query(`
                        UPDATE dbo.Slots
                        SET IsActive = 0
                        WHERE DoctorId = @Did 
                          AND SlotDate = @Date
                          AND CAST(StartTime AS TIME) >= CAST(@Start AS TIME)
                          AND CAST(StartTime AS TIME) < CAST(@End AS TIME)
                    `);
            }
            // Emergency Mode does NOT generate new slots.

        } else if (type === 'Extended Hours') {
            // --- EXTENDED HOURS: Add Slots (Handled by generator below) ---

        } else {
            // --- MANUAL / OTHER: REPLACE SCHEDULE (LEGACY) ---
            // Wipes existing empty slots and replaces with new range.

            // 1. Delete Unbooked Slots (Clean Slate)
            await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .query(`
                    DELETE FROM dbo.Tokens 
                    WHERE Status = 'Cancelled' 
                    AND SlotId IN (
                        SELECT SlotId FROM dbo.Slots 
                        WHERE DoctorId = @Did AND SlotDate = @Date 
                        AND SlotId NOT IN (SELECT SlotId FROM dbo.Tokens WHERE Status <> 'Cancelled')
                    )
                `);

            await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .query(`
                    DELETE FROM dbo.Slots 
                    WHERE DoctorId = @Did AND SlotDate = @Date 
                    AND SlotId NOT IN (SELECT SlotId FROM dbo.Tokens WHERE Status <> 'Cancelled')
                `);

            // 2. Deactivate Booked Slots (Preserve but Close)
            await pool.request()
                .input("DoctorId", doctorId)
                .input("Date", date)
                .query(`
                    UPDATE dbo.Slots 
                    SET IsActive = 0 
                    WHERE DoctorId = @DoctorId AND SlotDate = @Date
                `);
        }

        // Generate new slots for the override ranges (ONLY IF NOT EMERGENCY)
        // 1. Fetch MaxTokens (Common for all types)
        const settings = await pool.request().input("Did", doctorId).query("SELECT MaxTokensPerSlot FROM dbo.DoctorScheduleSettings WHERE DoctorId=@Did");
        const maxTokens = settings.recordset[0]?.MaxTokensPerSlot || 1;

        // 2. UPSERT Override Info to DoctorDateSchedules (ALWAYS RUNS)
        const checkSched = await pool.request()
            .input("Did", doctorId)
            .input("Date", date)
            .query("SELECT Id FROM dbo.DoctorDateSchedules WHERE DoctorId = @Did AND ScheduleDate = @Date");

        if (checkSched.recordset.length > 0) {
            // Update
            await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .input("MS", morningStart || null)
                .input("ME", morningEnd || null)
                .input("ES", eveningStart || null)
                .input("EE", eveningEnd || null)
                .input("Type", type || 'Manual Override')
                .input("Reason", req.body.overrideReason || null)
                .input("Max", maxTokens)
                .query(`
                    UPDATE dbo.DoctorDateSchedules 
                    SET MorningStart = @MS, MorningEnd = @ME, EveningStart = @ES, EveningEnd = @EE, 
                        OverrideType = @Type, OverrideReason = @Reason, MaxTokensPerSlot = @Max, UpdatedAt = SYSDATETIME()
                    WHERE DoctorId = @Did AND ScheduleDate = @Date
                `);
        } else {
            // Insert
            await pool.request()
                .input("Did", doctorId)
                .input("Date", date)
                .input("MS", morningStart || null)
                .input("ME", morningEnd || null)
                .input("ES", eveningStart || null)
                .input("EE", eveningEnd || null)
                .input("Type", type || 'Manual Override')
                .input("Reason", req.body.overrideReason || null)
                .input("Max", maxTokens)
                .query(`
                    INSERT INTO dbo.DoctorDateSchedules (DoctorId, ScheduleDate, MorningStart, MorningEnd, EveningStart, EveningEnd, MaxTokensPerSlot, OverrideType, OverrideReason)
                    VALUES (@Did, @Date, @MS, @ME, @ES, @EE, @Max, @Type, @Reason)
                `);
        }

        // 3. Generate new slots for the override ranges (ONLY IF NOT EMERGENCY)
        if (type !== 'Emergency') {
            const intervals = [];
            if (morningStart && morningEnd) intervals.push({ start: morningStart, end: morningEnd });
            if (eveningStart && eveningEnd) intervals.push({ start: eveningStart, end: eveningEnd });

            // Helper: Minutes Math
            const toMinutes = (timeStr) => {
                const [h, m] = timeStr.split(':').map(Number);
                return h * 60 + m;
            };
            const toTimeStr = (totalMins) => {
                const h = Math.floor(totalMins / 60);
                const m = totalMins % 60;
                return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            };

            const slotDuration = 5;

            for (const interval of intervals) {
                let currentMins = toMinutes(interval.start);
                const endMins = toMinutes(interval.end);

                while (currentMins < endMins) {
                    const nextMins = currentMins + slotDuration;
                    if (nextMins > endMins) break;

                    const slotStart = toTimeStr(currentMins);
                    const slotEnd = toTimeStr(nextMins);

                    // Upsert (Active=1)
                    await pool.request()
                        .input("DoctorId", doctorId)
                        .input("SlotDate", date)
                        .input("StartTime", sql.VarChar(5), slotStart)
                        .input("EndTime", sql.VarChar(5), slotEnd)
                        .input("MaxTokens", maxTokens)
                        .query(`
                            IF NOT EXISTS(SELECT 1 FROM dbo.Slots WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate AND StartTime = @StartTime)
                            BEGIN
                                INSERT INTO dbo.Slots(DoctorId, SlotDate, StartTime, EndTime, MaxTokens, IsActive)
                                VALUES(@DoctorId, @SlotDate, @StartTime, @EndTime, @MaxTokens, 1)
                            END
                            ELSE
                            BEGIN
                                UPDATE dbo.Slots SET IsActive = 1, MaxTokens = @MaxTokens 
                                WHERE DoctorId = @DoctorId AND SlotDate = @SlotDate AND StartTime = @StartTime
                            END
                        `);
                    currentMins = nextMins;
                }
            }
        }

        res.json({ status: "success", message: "Override applied" });

    } catch (e) {
        console.error("Override error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// 6. Cancel Override (Restore Defaults)
app.delete("/api/navabharath/doctor/schedule/override", async (req, res) => {
    try {
        const { doctorId, date } = req.body;
        const pool = await getPool();

        // 1. Delete the specific override record
        // Wait, we need to know WHERE the override is stored.
        // If "Override" was just INSERTing generic slots, we don't have a record in "DoctorDateSchedules" unless we used /settings endpoint.

        // However, the user said "if user cancel override".
        // If they used "Extended Hours", we just added slots to dbo.Slots. We didn't necessarily add to DoctorDateSchedules?
        // Let's check the POST /override implementation again.

        // It seems POST /override just INSERTS into dbo.Slots directly. It DOES NOT update DoctorDateSchedules.
        // This is inconsistent.

        // If they used "Update for this Date" (POST /settings), it updates DoctorDateSchedules.
        // If they used "Set Override" (POST /override), it manipulates Slots directly.

        // BUT, to "Restore Defaults", we just need to:
        // 1. Delete ALL slots for that date (except booked ones).
        // 2. Call generateDoctorSlots(..., date). 
        //    Since generateDoctorSlots checks DoctorDateSchedules, if we didn't add an entry there, it will use Defaults.
        //    If we DID add an entry there (vis "Update for this Date"), we should delete it too.

        // So safe logic:
        // 1. Delete from DoctorDateSchedules WHERE Date = @Date
        // 2. Delete from Slots WHERE Date = @Date AND Booked = 0
        // 3. generateDoctorSlots(..., date) -> This will pull from Defaults.

        await pool.request()
            .input("Did", doctorId)
            .input("Date", date)
            .query("DELETE FROM dbo.DoctorDateSchedules WHERE DoctorId = @Did AND ScheduleDate = @Date");

        // We also need to clear the modified slots to make room for defaults
        // BUT we must keep booked slots.
        // And generateDoctorSlots handles "IsActive" upsert?
        // Ideally we should wipe the slate clean for that date (except bookings)

        // First, delete cancelled tokens associated with the slots we are about to delete
        // This prevents FK_Tokens_Slots_SlotId conflicts
        await pool.request()
            .input("Did", doctorId)
            .input("Date", date)
            .query(`
                DELETE FROM dbo.Tokens 
                WHERE Status = 'Cancelled' 
                AND SlotId IN (
                    SELECT SlotId FROM dbo.Slots 
                    WHERE DoctorId = @Did AND SlotDate = @Date 
                    AND SlotId NOT IN (SELECT SlotId FROM dbo.Tokens WHERE Status <> 'Cancelled')
                )
            `);

        await pool.request()
            .input("Did", doctorId)
            .input("Date", date)
            .query(`
                DELETE FROM dbo.Slots 
                WHERE DoctorId = @Did AND SlotDate = @Date 
                AND SlotId NOT IN (SELECT SlotId FROM dbo.Tokens WHERE Status <> 'Cancelled')
            `);

        // Now regenerate from Default Settings
        await generateDoctorSlots(pool, doctorId, date);

        res.json({ status: "success", message: "Override cancelled, defaults restored" });

    } catch (e) {
        console.error("Cancel override error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

// Helper to format time safely
// Helper to format time safely
function formatTime(timeInput) {
    if (!timeInput) return '--:--';
    let timeStr = timeInput;
    // If Date object
    if (timeInput instanceof Date) {
        timeStr = timeInput.toISOString();
    }
    // Ensure string
    timeStr = String(timeStr);

    if (timeStr.includes('T')) {
        return timeStr.split('T')[1].slice(0, 5);
    }
    if (timeStr.includes(':')) {
        return timeStr.slice(0, 5);
    }
    return timeStr;
}


// 2. Reset Password
app.post("/api/navabharath/doctor/reset-password", async (req, res) => {
    try {
        const { userId, newPassword } = req.body;
        if (!userId || !newPassword) {
            return res.status(400).json({ status: "error", message: "Missing fields" });
        }
        const pool = await getPool();

        await pool.request()
            .input("UserId", userId)
            .input("Password", newPassword)
            .query("UPDATE dbo.DoctorLogins SET Password = @Password, IsTempPassword = 0, UpdatedAt = SYSDATETIME() WHERE UserId = @UserId");

        res.json({ status: "success", message: "Password updated successfully" });
    } catch (err) {
        console.error("Reset password error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 3. Register Clinic
// 3. Register Clinic
app.post("/api/navabharath/doctor/register-clinic", async (req, res) => {
    try {
        const { userId, fullName, phoneNumber, email, specialization, licenseNumber, clinicName, clinicAddress, morningStart, morningEnd, eveningStart, eveningEnd, maxTokens, profileImage } = req.body;
        if (!userId || !fullName) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        const pool = await getPool();

        // 1. Check if Doctor already exists for this UserId
        const checkRes = await pool.request()
            .input("UserId", userId)
            .query("SELECT DoctorId FROM dbo.Doctors WHERE UserId = @UserId");

        let doctorId;
        let isNewDoctor = true;

        if (checkRes.recordset.length > 0) {
            // Reject if already exists
            return res.status(400).json({ status: "error", message: "Doctor profile already exists. Please login." });
        } else {
            doctorId = await generateDoctorId(pool);
            console.log(`Generating new DoctorId for UserId ${userId}: ${doctorId}`);
        }





        if (isNewDoctor) {
            await pool.request()
                .input("DoctorId", doctorId)
                .input("UserId", userId)
                .input("FullName", fullName)
                .input("PhoneNumber", phoneNumber)
                .input("Email", email)
                .input("Specialization", specialization)
                .input("LicenseNumber", licenseNumber)
                .input("ClinicName", clinicName)
                .input("ClinicAddress", clinicAddress)
                .input("ProfilePhotoUrl", profileImage || null)
                .query(`
                    INSERT INTO dbo.Doctors(DoctorId, UserId, FullName, PhoneNumber, Email, Specialization, LicenseNumber, ClinicName, ClinicAddress, ProfilePhotoUrl)
                    VALUES(@DoctorId, @UserId, @FullName, @PhoneNumber, @Email, @Specialization, @LicenseNumber, @ClinicName, @ClinicAddress, @ProfilePhotoUrl)
                `);
        } else {
            await pool.request()
                .input("DoctorId", doctorId)
                .input("FullName", fullName)
                .input("PhoneNumber", phoneNumber)
                .input("Email", email)
                .input("Specialization", specialization)
                .input("LicenseNumber", licenseNumber)
                .input("ClinicName", clinicName)
                .input("ClinicAddress", clinicAddress)
                .input("ProfilePhotoUrl", profileImage || null)
                .query(`
                    UPDATE dbo.Doctors
                    SET FullName = @FullName, PhoneNumber = @PhoneNumber, Email = @Email, Specialization = @Specialization, 
                        LicenseNumber = @LicenseNumber, ClinicName = @ClinicName, ClinicAddress = @ClinicAddress, ProfilePhotoUrl = COALESCE(@ProfilePhotoUrl, ProfilePhotoUrl)
                    WHERE DoctorId = @DoctorId
                `);
        }


        if (isNewDoctor) {
            await pool.request()
                .input("DoctorId", doctorId)
                .input("UserId", userId)
                .query("UPDATE dbo.DoctorLogins SET DoctorId = @DoctorId WHERE UserId = @UserId");
        }

        // 🔥 NEW: Save Schedule Settings (UPSERT)
        const mStart = morningStart || "09:00";
        const mEnd = morningEnd || "13:00";
        const eStart = eveningStart || "17:00";
        const eEnd = eveningEnd || "21:00";
        const maxT = maxTokens ? parseInt(maxTokens) : 1;

        // Check if settings exist
        const checkSettings = await pool.request()
            .input("DoctorId", doctorId)
            .query("SELECT * FROM dbo.DoctorScheduleSettings WHERE DoctorId = @DoctorId");

        if (checkSettings.recordset.length === 0) {
            await pool.request()
                .input("DoctorId", doctorId)
                .input("MorningStart", sql.VarChar, mStart)
                .input("MorningEnd", sql.VarChar, mEnd)
                .input("EveningStart", sql.VarChar, eStart)
                .input("EveningEnd", sql.VarChar, eEnd)
                .input("MaxTokens", maxT)
                .input("Duration", 5) // Default 5 mins
                .query(`
                    INSERT INTO dbo.DoctorScheduleSettings(DoctorId, MorningStart, MorningEnd, EveningStart, EveningEnd, MaxTokensPerSlot, SlotDurationMinutes)
                    VALUES(@DoctorId, CAST(@MorningStart AS TIME), CAST(@MorningEnd AS TIME), CAST(@EveningStart AS TIME), CAST(@EveningEnd AS TIME), @MaxTokens, @Duration)
                `);
        } else {
            // Optional: Update settings on re-registration? Maybe usually not desired to reset schedule, but let's assume if they are re-registering they might be correcting details. 
            // For safety, let's ONLY update if it was a "new" doctor or user explicitly requested (which we don't know).
            // Actually, if duplicate submission happens efficiently, we might not want to reset schedule.
            // Let's leave existing schedule if it exists to avoid overwriting custom changes.
            console.log("Schedule settings already exist, skipping default overwrite.");
        }

        // 🔥 NEW: Generate Slots for next 30 days
        const today = new Date();
        for (let i = 0; i < 30; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            await generateDoctorSlots(pool, doctorId, dateStr);
        }

        res.json({ status: "success", message: "Clinic registered and schedule created", doctorId });
    } catch (err) {
        console.error("Register clinic error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 4. Get Doctor Profile
// 4. Get Doctor Profile (Duplicate removed - using logic from top of file if needed, or keeping this if unique)
// Checking... the top one logic handles OR DoctorId. This one handles UserId.
// Top one is better.
// Commenting this out to avoid conflicts.
/*
app.get("/api/navabharath/doctors/profile/:userId", async (req, res) => {
   // ... Duplicate logic removed ...
});
*/

// 5. Get Doctor Queue
app.get("/api/navabharath/doctor/queue", async (req, res) => {
    try {
        const { doctorId, date } = req.query;
        if (!doctorId) return res.status(400).json({ status: "error", message: "Missing doctorId" });

        const pool = await getPool();

        // Auto-update overdue patients to Pending status
        // If current time > slot EndTime and Status = 'Booked', change to 'Pending'
        const currentDate = date || new Date().toISOString().split('T')[0];

        // 🚀 FIX: Use IST Time for Comparison (Azure Servers are UTC)
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC + 5:30
        const istDate = new Date(utcTime + istOffset);

        const hours = String(istDate.getHours()).padStart(2, '0');
        const minutes = String(istDate.getMinutes()).padStart(2, '0');
        const currentTime = `${hours}:${minutes}`; // HH:MM in IST

        // UPDATE with OUTPUT to capture affected patients
        const updateResult = await pool.request()
            .input("DoctorId", doctorId)
            .input("Date", currentDate)
            .input("CurrentTime", currentTime)
            .query(`
                UPDATE t
                SET t.Status = 'Pending'
                OUTPUT INSERTED.PatientId, INSERTED.TokenNumber, INSERTED.TokenId
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @DoctorId 
                  AND s.SlotDate = @Date
                  AND t.Status = 'Booked'
                  AND CAST(s.EndTime AS TIME) < CAST(@CurrentTime AS TIME)
            `);

        // Notify affected patients
        const pendingTokens = updateResult.recordset;
        if (pendingTokens.length > 0) {
            // We can do this asynchronously to not delay the queue response
            (async () => {
                for (const token of pendingTokens) {
                    if (token.PatientId) {
                        try {
                            // 1. Insert Notification
                            const title = "Token Pending ⏳";
                            const msg = "Your token time has passed. Please check the app.";
                            await pool.request()
                                .input("Pid", token.PatientId)
                                .input("Title", title)
                                .input("Message", msg)
                                .input("Type", "warning")
                                .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                            // 2. Send Push
                            const patRes = await pool.request().input("Pid", token.PatientId).query("SELECT PushToken FROM dbo.Patients WHERE PatientId = @Pid");
                            const pushToken = patRes.recordset[0]?.PushToken;
                            if (pushToken) {
                                await sendPushNotification(pushToken, title, msg, { tokenId: token.TokenId, status: 'Pending' });
                            }
                        } catch (e) {
                            console.error(`Failed to notify patient ${token.PatientId} for pending token:`, e);
                        }
                    }
                }
            })();
        }

        // Fetch queue data
        const result = await pool.request()
            .input("DoctorId", doctorId)
            .input("Date", currentDate)
            .input("SortBy", req.query.sortBy || 'time')
            .query(`
                SELECT t.*, s.StartTime, s.EndTime,
                        p.FullName as PatientName, p.PhoneNumber, p.Email, p.Age, p.Gender,
                        CASE WHEN t.ForSomeoneElse = 1 THEN t.GuestName ELSE p.FullName END as DisplayName,
                            CASE WHEN t.ForSomeoneElse = 1 THEN t.GuestPhone ELSE p.PhoneNumber END as DisplayPhone,
                                CASE WHEN t.ForSomeoneElse = 1 THEN t.GuestEmail ELSE p.Email END as DisplayEmail,
                                CASE WHEN t.ForSomeoneElse = 1 THEN t.GuestAge ELSE p.Age END as DisplayAge,
                                CASE WHEN t.ForSomeoneElse = 1 THEN t.GuestGender ELSE p.Gender END as DisplayGender
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                LEFT JOIN dbo.Patients p ON t.PatientId = p.PatientId
                WHERE t.DoctorId = @DoctorId 
                  AND s.SlotDate = @Date
                ORDER BY 
                    CASE WHEN @SortBy = 'latest' THEN t.CreatedAt END DESC,
                    CASE WHEN @SortBy != 'latest' THEN t.TokenNumber END ASC
            `);

        res.json({ status: "success", queue: result.recordset });
    } catch (err) {
        console.error("Get doctor queue error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 📊 ANALYTICS & REPORTS API
app.get("/api/navabharath/doctor/reports/stats", async (req, res) => {
    try {
        const { doctorId } = req.query;
        if (!doctorId) return res.status(400).json({ status: "error", message: "Missing doctorId" });

        const pool = await getPool();
        const today = new Date().toISOString().split('T')[0];

        // 1. Daily Report (Today)
        const dailyRes = await pool.request()
            .input("Did", doctorId)
            .input("Date", today)
            .query(`
                SELECT 
                    COUNT(*) as Total,
                    SUM(CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END) as Completed,
                    SUM(CASE WHEN Status IN ('Booked', 'Pending', 'Waiting', 'InRoom') THEN 1 ELSE 0 END) as Waiting,
                    SUM(CASE WHEN Status = 'Cancelled' THEN 1 ELSE 0 END) as Cancelled
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did AND s.SlotDate = @Date
            `);
        const daily = dailyRes.recordset[0];

        // 2. Weekly Trends (Growth Vision: This Week vs Last Week)
        // Fetch 14 days of data total
        const weeklyRes = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT 
                    CAST(s.SlotDate AS DATE) as Date, 
                    COUNT(*) as Count
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did 
                  AND s.SlotDate >= DATEADD(day, -13, CAST(GETDATE() AS DATE)) -- Last 14 days
                  AND t.Status != 'Cancelled'
                GROUP BY CAST(s.SlotDate AS DATE)
                ORDER BY Date ASC
            `);

        const allDays = weeklyRes.recordset; // Should be up to 14 rows

        // Identify Date Ranges
        const todayDate = new Date();
        const startOfCurrentWeek = new Date(todayDate);
        startOfCurrentWeek.setDate(todayDate.getDate() - 6); // Last 7 days including today

        const startOfPrevWeek = new Date(todayDate);
        startOfPrevWeek.setDate(todayDate.getDate() - 13); // 7 days prior to that

        // Helper to format YYYY-MM-DD
        const toYMD = (d) => d.toISOString().split('T')[0];

        // Process Data into formatted arrays
        // We need exactly 7 points for each line to match them (Day 1 vs Day 1)
        const currentTw = [];
        const previousTw = [];

        for (let i = 0; i < 7; i++) {
            // Current Week Day
            const currD = new Date(startOfCurrentWeek);
            currD.setDate(currD.getDate() + i);
            const currStr = toYMD(currD);
            const currDayName = currD.toLocaleDateString('en-US', { weekday: 'short' });

            // Previous Week Day
            const prevD = new Date(startOfPrevWeek);
            prevD.setDate(prevD.getDate() + i);
            const prevStr = toYMD(prevD);

            // Find counts
            const currCount = allDays.find(r => toYMD(new Date(r.Date)) === currStr)?.Count || 0;
            const prevCount = allDays.find(r => toYMD(new Date(r.Date)) === prevStr)?.Count || 0;

            currentTw.push({ label: currDayName, value: currCount, date: currStr });
            previousTw.push({ label: currDayName, value: prevCount, date: prevStr }); // Label aligned to current week day
        }

        const weeklyData = { current: currentTw, previous: previousTw };

        // 3. Peak Hours (Aggregate of last 30 days)
        const peakRes = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT 
                    DATEPART(hour, s.StartTime) as Hour, 
                    COUNT(*) as Count
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did 
                  AND s.SlotDate >= DATEADD(day, -30, CAST(GETDATE() AS DATE))
                  AND t.Status != 'Cancelled'
                GROUP BY DATEPART(hour, s.StartTime)
                ORDER BY Count DESC
            `);

        // 4. Wait Times (Today)
        // Calculated as: StartedAt - SlotStartTime (roughly) or CreatedAt if walk-in? 
        // Best metric: Actual Wait = StartedAt - CheckInTime. But we don't have explicit CheckIn.
        // Let's use: StartedAt - Slot.StartTime (Delay)
        // Only for tokens that have StartedAt
        const waitRes = await pool.request()
            .input("Did", doctorId)
            .input("Date", today)
            .query(`
                SELECT 
                    AVG(DATEDIFF(minute, CAST(s.StartTime as TIME), CAST(t.StartedAt as TIME))) as AvgDelay
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did 
                  AND s.SlotDate = @Date
                  AND t.StartedAt IS NOT NULL
                  AND CAST(t.StartedAt AS TIME) > CAST(s.StartTime AS TIME) -- Only count delays
            `);

        // Maximum wait (purely based on current waiting list -> Time since StartTime)
        // OR historical max delay today
        const maxWaitRes = await pool.request()
            .input("Did", doctorId)
            .input("Date", today)
            .query(`
                SELECT TOP 1
                    DATEDIFF(minute, CAST(s.StartTime as TIME), CAST(GETDATE() AS TIME)) as MaxWaitMins
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did 
                  AND s.SlotDate = @Date
                  AND t.Status IN ('Booked', 'Pending', 'Waiting')
                  AND CAST(s.StartTime as TIME) < CAST(GETDATE() as TIME)
                ORDER BY s.StartTime ASC
            `);

        // 5. Efficiency Score (Gamification)
        const effRes = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT AVG(
                    CASE 
                        WHEN CAST(t.StartedAt AS TIME) < CAST(s.StartTime AS TIME) THEN 0 
                        ELSE DATEDIFF(minute, CAST(s.StartTime AS TIME), CAST(t.StartedAt AS TIME))
                    END
                ) as AvgDelay
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.DoctorId = @Did 
                  AND t.Status = 'Completed'
                  AND CAST(s.SlotDate AS DATE) = CAST(GETDATE() AS DATE)
                  AND t.StartedAt IS NOT NULL
            `);

        const avgDelay = effRes.recordset[0]?.AvgDelay || 0;
        let score = Math.max(0, 100 - avgDelay);

        let grade = 'A+';
        let color = '#10B981'; // Green

        if (score < 90) { grade = 'A'; color = '#34D399'; }
        if (score < 80) { grade = 'B'; color = '#FBBF24'; }
        if (score < 70) { grade = 'C'; color = '#F87171'; }
        if (score < 50) { grade = 'D'; color = '#EF4444'; }

        res.json({
            status: "success",
            data: {
                daily,
                weekly: weeklyData,
                peak: peakRes.recordset,
                wait: {
                    avg: waitRes.recordset[0]?.AvgDelay || 0,
                    max: maxWaitRes.recordset[0]?.MaxWaitMins || 0
                },
                efficiency: { score: Math.round(score), grade, color, avgDelay }
            }
        });

    } catch (e) {
        console.error("Reports error:", e);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 6. Update Token Status
app.post("/api/navabharath/doctor/update-status", async (req, res) => {
    try {
        const { tokenId, status } = req.body;
        if (!tokenId || !status) {
            return res.status(400).json({ status: "error", message: "Missing tokenId or status" });
        }
        const pool = await getPool();

        // 1. Fetch Token Details
        const tokenRes = await pool.request()
            .input("TokenId", tokenId)
            .query("SELECT TokenNumber, DoctorId, PatientId FROM dbo.Tokens WHERE TokenId = @TokenId");

        if (tokenRes.recordset.length > 0) {
            const { TokenNumber, DoctorId, PatientId } = tokenRes.recordset[0];

            // 2. Update Token Status in DB with Timestamps
            let updateQuery = "UPDATE dbo.Tokens SET Status = @Status";

            if (status === 'Serving' || status === 'InRoom') {
                updateQuery += ", StartedAt = SYSDATETIME()";
            } else if (status === 'Completed') {
                updateQuery += ", CompletedAt = SYSDATETIME()";
            }

            updateQuery += " WHERE TokenId = @TokenId";

            await pool.request()
                .input("TokenId", tokenId)
                .input("Status", status)
                .query(updateQuery);

            // 3. Handle Notifications based on Status
            if (PatientId) {
                let title, msg, type;
                let shouldNotify = false;

                if (status === 'Cancelled') {
                    title = "Booking Cancelled ❌";
                    msg = `Your token #${TokenNumber} has been cancelled by the doctor.`;
                    type = "warning";
                    shouldNotify = true;
                } else if (status === 'Rescheduled') {
                    title = "Booking Rescheduled 📅";
                    msg = `Your token #${TokenNumber} has been rescheduled. Please check your new time.`;
                    type = "info";
                    shouldNotify = true;
                } else if (status === 'Serving' || status === 'InRoom') {
                    // "InRoom" means "Serving"
                    title = "Your Turn Started 🔔";
                    msg = `Please get ready. Doctor has started your consultation for Token #${TokenNumber}.`;
                    type = "success";
                    shouldNotify = true;
                } else if (status === 'Completed') {
                    title = "Consultation Completed ✅";
                    msg = `Your consultation for Token #${TokenNumber} has been completed. Thank you.`;
                    type = "success";
                    shouldNotify = true;
                }

                if (shouldNotify) {
                    // A. Insert Notification Logic (Patient App History)
                    await pool.request()
                        .input("Pid", PatientId)
                        .input("Title", title)
                        .input("Message", msg)
                        .input("Type", type)
                        .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                    // B. Send Real Push Notification (Real-time)
                    const patTokenRes = await pool.request().input("Pid", PatientId).query("SELECT PushToken FROM dbo.Patients WHERE PatientId = @Pid");
                    const pushToken = patTokenRes.recordset[0]?.PushToken;

                    if (pushToken) {
                        await sendPushNotification(pushToken, title, msg, { tokenId, status });
                    } else {
                        console.log(`No push token for Patient ${PatientId}`);
                    }
                }
            }

            // 4. Handle Doctor Notifications (Only for Cancellation/Reschedule self-audit?)
            // Actually, usually doctor doesn't need push for their own actions, strictly logging.
            if (DoctorId && (status === 'Cancelled' || status === 'Rescheduled')) {
                await pool.request()
                    .input("DocId", DoctorId)
                    .input("Title", status === 'Rescheduled' ? "Booking Rescheduled" : "Booking Cancelled")
                    .input("Message", `You ${status.toLowerCase()} token #${TokenNumber}`)
                    .input("Type", "info")
                    .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@DocId, @Title, @Message, @Type)");
            }

        } else {
            // Token not found (Edge case)
            return res.status(404).json({ status: "error", message: "Token not found" });
        }

        res.json({ status: "success", message: "Status updated" });
    } catch (err) {
        console.error("Token status error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 7. Patient Authentication & Management (Restored)

// 1) Patient Register (Sign Up)
app.post("/api/navabharath/patients/register", async (req, res) => {
    try {
        const { fullName, phoneNumber, email, age, gender } = req.body;

        if (!fullName || !phoneNumber || !age || !gender) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        const pool = await getPool();

        const result = await pool.request()
            .input("PhoneNumber", phoneNumber)
            .query("SELECT PatientId FROM dbo.Patients WHERE PhoneNumber = @PhoneNumber");

        if (result.recordset.length > 0) {
            return res.status(400).json({ status: "error", message: "Phone number already registered. Please login." });
        }

        const patientId = await generatePatientId(pool);
        const otp = generateOtp();

        await pool.request()
            .input("PatientId", patientId)
            .input("FullName", fullName)
            .input("PhoneNumber", phoneNumber)
            .input("Email", email || null)
            .input("Age", age)
            .input("Gender", gender)
            .input("OTP", otp)
            .query(`
                INSERT INTO dbo.Patients (PatientId, FullName, PhoneNumber, Email, Age, Gender, OTP, IsVerified)
                VALUES (@PatientId, @FullName, @PhoneNumber, @Email, @Age, @Gender, @OTP, 0)
            `);

        res.json({
            status: "success",
            message: "Patient registered, OTP generated",
            patientId,
            otp,
        });
    } catch (err) {
        console.error("Register error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 2) Patient Login (Send OTP)
app.post("/api/navabharath/auth/login", async (req, res) => {
    try {
        const { phoneNumber } = req.body;

        if (!phoneNumber) {
            return res.status(400).json({ status: "error", message: "Phone number is required" });
        }

        const pool = await getPool();

        // Check if patient exists
        const result = await pool.request()
            .input("PhoneNumber", phoneNumber)
            .query("SELECT PatientId, FullName FROM dbo.Patients WHERE PhoneNumber = @PhoneNumber");

        if (result.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Phone number not found. Please sign up first." });
        }

        const patient = result.recordset[0];
        const otp = generateOtp();

        // Update OTP in database
        await pool.request()
            .input("PatientId", patient.PatientId)
            .input("OTP", otp)
            .query("UPDATE dbo.Patients SET OTP = @OTP WHERE PatientId = @PatientId");

        res.json({
            status: "success",
            message: "OTP sent successfully",
            patientId: patient.PatientId,
            otp,
        });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 3) Verify OTP
app.post("/api/navabharath/auth/verify-otp", async (req, res) => {
    try {
        const { patientId, otp } = req.body;

        if (!patientId || !otp) {
            return res.status(400).json({ status: "error", message: "patientId and otp are required" });
        }

        const pool = await getPool();

        const result = await pool.request()
            .input("PatientId", patientId)
            .input("OTP", otp)
            .query(`
                SELECT Id, FullName, PhoneNumber, Email, Age, Gender, IsVerified, ProfileImage
                FROM dbo.Patients
                WHERE PatientId = @PatientId AND OTP = @OTP
            `);

        if (result.recordset.length === 0) {
            return res.status(400).json({ status: "error", message: "Invalid OTP or PatientId" });
        }

        // Mark as verified, clear OTP
        await pool.request()
            .input("PatientId", patientId)
            .query("UPDATE dbo.Patients SET IsVerified = 1, OTP = NULL WHERE PatientId = @PatientId");

        const user = result.recordset[0];

        res.json({
            status: "success",
            message: "OTP verified, login success",
            patientId,
            fullName: user.FullName,
            phoneNumber: user.PhoneNumber,
            email: user.Email,
            age: user.Age,
            gender: user.Gender,
            profileImage: user.ProfileImage,
        });
    } catch (err) {
        console.error("Verify OTP error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 4) Saved Patients
app.get("/api/navabharath/patient/saved-patients/:patientId", async (req, res) => {
    try {
        const { patientId } = req.params;
        const pool = await getPool();
        const result = await pool.request()
            .input("PatientId", patientId)
            .query("SELECT * FROM dbo.SavedPatients WHERE PatientId = @PatientId ORDER BY CreatedAt DESC");
        res.json({ status: "success", savedPatients: result.recordset });
    } catch (err) {
        console.error("Get saved patients error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.post("/api/navabharath/patient/saved-patients", async (req, res) => {
    try {
        const { patientId, guestName, guestAge, guestGender, guestPhone, relationship } = req.body;

        if (!patientId || !guestName) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        const pool = await getPool();

        // Check for duplicates
        const check = await pool.request()
            .input("PatientId", patientId)
            .input("GuestName", guestName)
            .query("SELECT Id FROM dbo.SavedPatients WHERE PatientId = @PatientId AND GuestName = @GuestName");

        if (check.recordset.length > 0) {
            // Update existing
            await pool.request()
                .input("PatientId", patientId)
                .input("GuestName", guestName)
                .input("GuestAge", guestAge)
                .input("GuestGender", guestGender)
                .input("GuestPhone", guestPhone)
                .input("Relationship", relationship)
                .query(`
                    UPDATE dbo.SavedPatients 
                    SET GuestAge = @GuestAge, GuestGender = @GuestGender, GuestPhone = @GuestPhone, Relationship = @Relationship
                    WHERE PatientId = @PatientId AND GuestName = @GuestName
                `);
            return res.json({ status: "success", message: "Guest profile updated" });
        }

        await pool.request()
            .input("PatientId", patientId)
            .input("GuestName", guestName)
            .input("GuestAge", guestAge)
            .input("GuestGender", guestGender)
            .input("GuestPhone", guestPhone)
            .input("Relationship", relationship)
            .query(`
                INSERT INTO dbo.SavedPatients(PatientId, GuestName, GuestAge, GuestGender, GuestPhone, Relationship)
                VALUES(@PatientId, @GuestName, @GuestAge, @GuestGender, @GuestPhone, @Relationship)
            `);

        res.json({ status: "success", message: "Guest saved successfully" });

    } catch (err) {
        console.error("Save patient error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 5) Update Profile
app.post("/api/navabharath/patients/update", async (req, res) => {
    try {
        const { patientId, fullName, phoneNumber, email, age, gender, profileImage } = req.body;

        if (!patientId) {
            return res.status(400).json({ status: "error", message: "Patient ID is required" });
        }

        const pool = await getPool();

        await pool.request()
            .input("PatientId", patientId)
            .input("FullName", fullName)
            .input("PhoneNumber", phoneNumber)
            .input("Email", email)
            .input("Age", age)
            .input("Gender", gender)
            .input("ProfileImage", profileImage || null)
            .query(`
                UPDATE dbo.Patients
                SET FullName = @FullName,
                    PhoneNumber = @PhoneNumber,
                    Email = @Email,
                    Age = @Age,
                    Gender = @Gender,
                    ProfileImage = @ProfileImage
                WHERE PatientId = @PatientId
            `);

        res.json({
            status: "success",
            message: "Profile updated successfully",
            data: { patientId, fullName, phoneNumber, email, age, gender, profileImage }
        });

    } catch (err) {
        console.error("Update profile error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 5. Update Push Token (Patient)
app.post("/api/navabharath/patients/update-push-token", async (req, res) => {
    try {
        const { patientId, token, platform } = req.body;

        // Strict Validation: Reject null, undefined, "null", "undefined", empty string
        if (!token || token === "null" || token === "undefined" || token.trim() === "") {
            // We return success to not break the client, but we DO NOT update the DB.
            console.log(`Skipping push token update for Patient ${patientId}: Invalid token '${token}'`);
            return res.json({ status: "success", message: "Push token skipped (invalid)" });
        }

        if (!patientId) {
            return res.status(400).json({ status: "error", message: "Missing patientId" });
        }

        const pool = await getPool();
        await pool.request()
            .input("PatientId", patientId)
            .input("Token", token)
            .input("Platform", platform || 'android')
            .query("UPDATE dbo.Patients SET PushToken = @Token WHERE PatientId = @PatientId");

        res.json({ status: "success", message: "Push token updated" });
    } catch (err) {
        console.error("Update push token error (Patient):", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 6. Update Push Token (Doctor)
app.post("/api/navabharath/doctor/update-push-token", async (req, res) => {
    try {
        const { doctorId, token, platform } = req.body;

        // Strict Validation
        if (!token || token === "null" || token === "undefined" || token.trim() === "") {
            console.log(`Skipping push token update for Doctor ${doctorId}: Invalid token '${token}'`);
            return res.json({ status: "success", message: "Push token skipped (invalid)" });
        }

        if (!doctorId) {
            return res.status(400).json({ status: "error", message: "Missing doctorId" });
        }

        const pool = await getPool();
        await pool.request()
            .input("DoctorId", doctorId)
            .input("Token", token)
            .input("Platform", platform || 'android')
            .query("UPDATE dbo.Doctors SET PushToken = @Token WHERE DoctorId = @DoctorId");

        res.json({ status: "success", message: "Push token updated" });
    } catch (err) {
        console.error("Update push token error (Doctor):", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 7. Notifications
app.get("/api/navabharath/notifications/:patientId", async (req, res) => {
    try {
        const { patientId } = req.params;
        const pool = await getPool();
        const result = await pool.request()
            .input("PatientId", patientId)
            .query("SELECT * FROM dbo.Notifications WHERE PatientId = @PatientId ORDER BY CreatedAt DESC");
        res.json({ status: "success", notifications: result.recordset });
    } catch (err) {
        console.error("Get notifications error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.post("/api/navabharath/notifications/mark-read", async (req, res) => {
    try {
        const { patientId } = req.body;
        const pool = await getPool();

        await pool.request()
            .input("PatientId", patientId)
            .query("UPDATE dbo.Notifications SET IsRead = 1 WHERE PatientId = @PatientId");

        res.json({ status: "success", message: "All notifications marked as read" });
    } catch (err) {
        console.error("Mark all read error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.post("/api/navabharath/notifications/mark-single-read", async (req, res) => {
    try {
        const { notificationId } = req.body;
        const pool = await getPool();

        await pool.request()
            .input("NotificationId", notificationId)
            .query("UPDATE dbo.Notifications SET IsRead = 1 WHERE Id = @NotificationId");

        res.json({ status: "success", message: "Notification marked as read" });
    } catch (err) {
        console.error("Mark single read error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.delete("/api/navabharath/notifications/clear", async (req, res) => {
    try {
        const { patientId } = req.body;
        const pool = await getPool();

        await pool.request()
            .input("PatientId", patientId)
            .query("DELETE FROM dbo.Notifications WHERE PatientId = @PatientId");

        res.json({ status: "success", message: "Notifications cleared" });
    } catch (err) {
        console.error("Clear notifications error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});


// Doctor Notifications
app.get("/api/navabharath/doctor/notifications/:doctorId", async (req, res) => {
    try {
        const { doctorId } = req.params;
        const pool = await getPool();

        const result = await pool.request()
            .input("DoctorId", doctorId)
            .query("SELECT * FROM dbo.DoctorNotifications WHERE DoctorId = @DoctorId ORDER BY CreatedAt DESC");

        res.json({ status: "success", notifications: result.recordset });
    } catch (err) {
        console.error("Get doctor notifications error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.post("/api/navabharath/doctor/notifications/mark-read", async (req, res) => {
    try {
        const { doctorId, notificationId } = req.body;
        const pool = await getPool();

        if (notificationId) {
            // Mark specific notification as read
            await pool.request()
                .input("Id", notificationId)
                .query("UPDATE dbo.DoctorNotifications SET IsRead = 1 WHERE Id = @Id");
        } else {
            // Mark all notifications for this doctor as read
            await pool.request()
                .input("DoctorId", doctorId)
                .query("UPDATE dbo.DoctorNotifications SET IsRead = 1 WHERE DoctorId = @DoctorId");
        }

        res.json({ status: "success", message: "Marked as read" });
    } catch (err) {
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

app.delete("/api/navabharath/doctor/notifications/clear/:doctorId", async (req, res) => {
    try {
        const { doctorId } = req.params;
        const pool = await getPool();
        await pool.request()
            .input("DoctorId", doctorId)
            .query("DELETE FROM dbo.DoctorNotifications WHERE DoctorId = @DoctorId");

        res.json({ status: "success", message: "Notifications cleared" });
    } catch (err) {
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 🔥 NEW: Notify Clinic Status Change (Start/Pause/Close)
app.post("/api/navabharath/doctor/clinic-status/notify", async (req, res) => {
    try {
        const { doctorId, status } = req.body; // status: 'open', 'paused', 'closed'
        const pool = await getPool();

        let message = "";
        let title = "";
        let type = "info";

        switch (status) {
            case 'open':
                title = "Clinic Started";
                message = "The doctor has started the clinic. Token numbers will be called shortly.";
                type = "success";
                break;
            case 'paused':
                title = "Clinic Paused";
                message = "The doctor has paused the clinic for a short break. Please wait.";
                type = "warning";
                break;
            case 'closed':
                title = "Clinic Closed";
                message = "The doctor has closed the clinic. Please check your token status.";
                type = "error"; // Use error/red for closed
                break;
            default:
                return res.status(400).json({ status: "error", message: "Invalid status" });
        }

        // Find patients with active tokens for TODAY
        console.log("DEBUG: Executing Clinic Status Notify Query for Doctor:", doctorId);
        const result = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT DISTINCT t.PatientId, p.PushToken
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                LEFT JOIN dbo.Patients p ON t.PatientId = p.PatientId
                WHERE t.DoctorId = @Did 
                AND s.SlotDate = CAST(SYSDATETIME() AS DATE)
                AND t.Status IN ('Booked', 'Pending', 'Waiting')
            `);

        const patients = result.recordset;

        if (patients.length > 0) {
            for (const p of patients) {
                // DB Notification
                await pool.request()
                    .input("Pid", p.PatientId)
                    .input("Title", title)
                    .input("Message", message)
                    .input("Type", type)
                    .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                // Push Notification
                if (p.PushToken) {
                    await sendPushNotification(p.PushToken, title, message, { type: "clinic_status", status: status });
                }
            }
        }

        res.json({ status: "success", count: patients.length, message: "Notifications sent" });

    } catch (err) {
        console.error("Clinic status notify error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Broadcast message to today's patients
app.post("/api/navabharath/doctor/broadcast", async (req, res) => {
    try {
        const { doctorId, message } = req.body;


        const pool = await getPool();

        // Find patients with active tokens for TODAY
        const result = await pool.request()
            .input("Did", doctorId)
            .query(`
                SELECT DISTINCT t.PatientId, p.PushToken
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                LEFT JOIN dbo.Patients p ON t.PatientId = p.PatientId
                WHERE t.DoctorId = @Did 
                AND s.SlotDate = CAST(SYSDATETIME() AS DATE)
                AND t.Status IN ('Booked', 'Pending', 'Waiting')
            `);

        const patients = result.recordset;


        if (patients.length > 0) {
            for (const p of patients) {
                // DB Notification
                await pool.request()
                    .input("Pid", p.PatientId)
                    .input("Title", "Doctor Broadcast 📢")
                    .input("Message", message)
                    .input("Type", "info")
                    .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type) VALUES (@Pid, @Title, @Message, @Type)");

                // Push Notification
                if (p.PushToken) {
                    await sendPushNotification(p.PushToken, "Doctor Message 📢", message, { type: "broadcast" });
                }
            }
        }

        res.json({ status: "success", count: patients.length, message: "Broadcast sent" });

    } catch (err) {
        console.error("Broadcast error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// Health check
app.get("/api/navabharath/health", async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query("SELECT COUNT(*) AS count FROM dbo.Patients");
        res.json({ status: "ok", patientsCount: result.recordset[0].count });
    } catch (err) {
        console.error(err);
        res.status(500).json({ status: "error", message: "DB error" });
    }
});


// ==========================================
// 🔥 NEW PATIENT APP ENDPOINTS
// ==========================================

// 1. Get All Doctors (Public) - Optimized with Pagination
app.get("/api/navabharath/public/doctors", async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const pool = await getPool();

        // Optimized Query: Specific Columns + Pagination
        const result = await pool.request()
            .input("Offset", offset)
            .input("Limit", limit)
            .query(`
                SELECT DoctorId, FullName, Specialization, ProfilePhotoUrl, ClinicName, ClinicAddress 
                FROM dbo.Doctors 
                ORDER BY FullName ASC 
                OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
            `);

        res.json({ status: "success", doctors: result.recordset, page, limit });
    } catch (err) {
        console.error("Get public doctors error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 2. Get Slots for Doctor & Date
app.get("/api/navabharath/slots", async (req, res) => {
    try {
        const { doctorId, date } = req.query;
        if (!doctorId || !date) {
            return res.status(400).json({ status: "error", message: "Missing doctorId or date" });
        }

        const pool = await getPool();

        // 1. Check Holiday
        const holidayRes = await pool.request()
            .input("DoctorId", doctorId)
            .input("Date", date)
            .query("SELECT * FROM dbo.DoctorHolidays WHERE DoctorId = @DoctorId AND HolidayDate = @Date");

        if (holidayRes.recordset.length > 0) {
            return res.json({
                status: "success",
                holiday: { isHoliday: true, reason: holidayRes.recordset[0].Reason || "Doctor on Leave" },
                slots: []
            });
        }

        // 2. Get Data-driven Slots
        // Join with Tokens to get current count of 'Booked'/'Pending'/'Waiting'/'InRoom' tokens (active tokens)
        // Exclude 'Cancelled' or 'Completed' from count if that's the rule, but usually capacity includes completed? 
        // Spec says: "Completed slots must not appear in patient booking". 
        // Actually, capacity usually means how many booked. If 5 people booked and completed, slot is full.
        // So we count ALL tokens except 'Cancelled'.

        const result = await pool.request()
            .input("DoctorId", doctorId)
            .input("Date", date)
            .query(`
                SELECT 
                    s.SlotId, 
                    CONVERT(varchar(5), s.StartTime, 108) as StartTime, 
                    CONVERT(varchar(5), s.EndTime, 108) as EndTime, 
                    s.MaxTokens,
                    s.IsActive,
                    (SELECT COUNT(*) FROM dbo.Tokens t WHERE t.SlotId = s.SlotId AND t.Status NOT IN ('Cancelled', 'Rescheduled')) as TokenCount,
                    COALESCE(SUM(s.MaxTokens) OVER (PARTITION BY s.SessionType ORDER BY s.StartTime ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) + 1 as StartTokenNumber
                FROM dbo.Slots s
                WHERE s.DoctorId = @DoctorId 
                  AND s.SlotDate = @Date
                  AND s.IsActive = 1
                  AND (s.SlotDate > CAST(SYSDATETIME() AS DATE) OR (s.SlotDate = CAST(SYSDATETIME() AS DATE) AND s.StartTime >= CAST(SYSDATETIME() AS TIME)))
                ORDER BY s.StartTime
            `);

        // AUTO-GENERATE if missing
        if (result.recordset.length === 0) {

            await generateDoctorSlots(pool, doctorId, date);

            // Re-fetch
            const result2 = await pool.request()
                .input("DoctorId", doctorId)
                .input("Date", date)
                .query(`
                SELECT 
                    s.SlotId, 
                    CONVERT(varchar(5), s.StartTime, 108) as StartTime, 
                    CONVERT(varchar(5), s.EndTime, 108) as EndTime, 
                    s.MaxTokens,
                    s.IsActive,
                    (SELECT COUNT(*) FROM dbo.Tokens t WHERE t.SlotId = s.SlotId AND t.Status NOT IN ('Cancelled', 'Rescheduled')) as TokenCount,
                    COALESCE(SUM(s.MaxTokens) OVER (PARTITION BY s.SessionType ORDER BY s.StartTime ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) + 1 as StartTokenNumber
                FROM dbo.Slots s
                WHERE s.DoctorId = @DoctorId 
                  AND s.SlotDate = @Date
                  AND s.IsActive = 1
                  AND (s.SlotDate > CAST(SYSDATETIME() AS DATE) OR (s.SlotDate = CAST(SYSDATETIME() AS DATE) AND s.StartTime >= CAST(SYSDATETIME() AS TIME)))
                ORDER BY s.StartTime
            `);

            return res.json({ status: "success", slots: result2.recordset });
        }


        res.json({ status: "success", slots: result.recordset });

    } catch (err) {
        console.error("Get slots error:", err);
        res.status(500).json({ status: "error", message: "Server error" });
    }
});

// 3. Book Token
app.post("/api/navabharath/tokens/book", async (req, res) => {
    try {
        const { doctorId, slotId, patientId, forSomeoneElse, guestName, guestAge, guestGender, guestPhone, guestEmail, relationship } = req.body;

        if (!doctorId || !slotId) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        const pool = await getPool();

        // Check if Slot exists and is Active
        const slotCheck = await pool.request()
            .input("SlotId", slotId)
            .query("SELECT MaxTokens, IsActive, StartTime, DoctorId, SlotDate, SessionType FROM dbo.Slots WHERE SlotId = @SlotId");

        if (slotCheck.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Slot not found" });
        }

        const slot = slotCheck.recordset[0];
        if (!slot.IsActive) {
            return res.status(400).json({ status: "error", message: "Slot is not active" });
        }

        // Check Capacity
        const countRes = await pool.request()
            .input("SlotId", slotId)
            .query("SELECT COUNT(*) as Count FROM dbo.Tokens WHERE SlotId = @SlotId AND Status NOT IN ('Cancelled', 'Rescheduled')");

        const currentCount = countRes.recordset[0].Count;

        if (currentCount >= slot.MaxTokens) {
            return res.status(400).json({ status: "error", message: "Slot is fully booked" });
        }

        // Check if Patient already booked this slot (Prevent Duplicates)
        if (!forSomeoneElse && patientId) {
            const dupCheck = await pool.request()
                .input("SlotId", slotId)
                .input("PatientId", patientId)
                .query("SELECT TokenId FROM dbo.Tokens WHERE SlotId = @SlotId AND PatientId = @PatientId AND Status != 'Cancelled'");

            if (dupCheck.recordset.length > 0) {
                return res.status(400).json({ status: "error", message: "You have already booked a token for this slot." });
            }
        }

        // Generate Token Number based on Slot Position (Cumulative)
        const priorSlotsRes = await pool.request()
            .input("Did", doctorId)
            .input("Date", slot.SlotDate)
            .input("StartTime", slot.StartTime)
            .input("SessionType", slot.SessionType || 'Morning') // Should exist but fallback safely
            .query("SELECT SUM(MaxTokens) as PriorSum FROM dbo.Slots WHERE DoctorId = @Did AND SlotDate = @Date AND SessionType = @SessionType AND StartTime < CAST(@StartTime AS TIME)");

        const priorSum = priorSlotsRes.recordset[0].PriorSum || 0;
        const tokenNumber = priorSum + currentCount + 1;


        // Insert Token
        const insertRes = await pool.request()
            .input("DoctorId", doctorId)
            .input("PatientId", patientId || null)
            .input("SlotId", slotId)
            .input("TokenNumber", tokenNumber)
            .input("ForSomeoneElse", forSomeoneElse ? 1 : 0)
            .input("GuestName", guestName || null)
            .input("GuestAge", guestAge || null)
            .input("GuestGender", guestGender || null)
            .input("GuestPhone", guestPhone || null)
            .input("GuestEmail", guestEmail || null)
            .input("Relationship", relationship || null)
            .input("Status", "Booked")
            .query(`
                INSERT INTO dbo.Tokens (DoctorId, PatientId, SlotId, TokenNumber, Status, ForSomeoneElse, GuestName, GuestAge, GuestGender, GuestPhone, GuestEmail, Relationship)
                OUTPUT INSERTED.TokenId
                VALUES (@DoctorId, @PatientId, @SlotId, @TokenNumber, @Status, @ForSomeoneElse, @GuestName, @GuestAge, @GuestGender, @GuestPhone, @GuestEmail, @Relationship)
            `);

        const newTokenId = insertRes.recordset[0].TokenId;

        // Calculate Date/Time for Notifications
        const timeString = new Date(slot.StartTime).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true });
        const dateString = new Date(slot.SlotDate).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
        const formattedDateTime = `${dateString} at ${timeString}`;

        // ---------------------------------------------------------
        // 🔔 NOTIFICATION LOGIC: Notify Doctor of New Booking
        // ---------------------------------------------------------
        try {
            console.log("DEBUG: Fetching Doctor Push Token for:", doctorId);
            // 1. Fetch Doctor Push Token & Name (for response)
            // Using explicit alias PT to avoid any column name confusion
            const docRes = await pool.request()
                .input("DoctorId", doctorId)
                .query("SELECT FullName, PushToken as PT FROM dbo.Doctors WHERE DoctorId = @DoctorId");

            const doctorData = docRes.recordset[0];
            const doctorToken = doctorData?.PT;
            console.log("DEBUG: Found Doctor Token:", doctorToken ? "YES" : "NO");

            // 2. Insert into Doctor Notifications Table (In-App History)
            const notifTitle = "New Booking 🎫";
            const notifMsg = `Token #${tokenNumber} booked by ${guestName || (patientId ? 'Patient' : 'Guest')} for ${formattedDateTime}.`;

            await pool.request()
                .input("DocId", doctorId)
                .input("Title", notifTitle)
                .input("Message", notifMsg)
                .input("Type", "success")
                .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type, IsRead, CreatedAt) VALUES (@DocId, @Title, @Message, @Type, 0, SYSDATETIME())");

            // 3. Send Push Notification to Doctor
            if (doctorToken) {
                console.log("DEBUG: Sending Push to Doctor");
                await sendPushNotification(doctorToken, notifTitle, notifMsg, { tokenId: newTokenId, type: 'new_booking' });
            }

        } catch (notifError) {
            console.error("Failed to send booking notification to doctor:", notifError);
            console.error(notifError.originalError || notifError); // Log detailed error
        }
        // ---------------------------------------------------------


        // Create Notification for Patient (Optional but good UX)
        if (patientId) {
            await pool.request()
                .input("Pid", patientId)
                .input("Title", "Token Booked")
                .input("Message", `Your token #${tokenNumber} for ${formattedDateTime} has been booked successfully.`)
                .input("Type", "Booking")
                .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type, IsRead, CreatedAt) VALUES (@Pid, @Title, @Message, @Type, 0, SYSDATETIME())");
        }

        // --- SEND PUSH NOTIFICATIONS ---

        // 1. To Patient
        const patTokenRes = await pool.request().input("Pid", patientId).query("SELECT PushToken FROM dbo.Patients WHERE PatientId = @Pid");
        const patPushToken = patTokenRes.recordset[0]?.PushToken;
        if (patPushToken) {
            await sendPushNotification(
                patPushToken,
                "Booking Confirmed! ✅",
                `Your token #${tokenNumber} for ${formattedDateTime} is confirmed.`,
                { tokenId: newTokenId, tokenNumber: tokenNumber, doctorId: doctorId, slotId: slotId }
            );
        }

        // 2. To Doctor
        const docTokenRes = await pool.request().input("Did", doctorId).query("SELECT PushToken FROM dbo.Doctors WHERE DoctorId = @Did");
        const docPushToken = docTokenRes.recordset[0]?.PushToken;
        if (docPushToken) {
            await sendPushNotification(
                docPushToken,
                "New Booking 🎟️",
                `Token #${tokenNumber} booked by ${guestName || "Patient"}.`,
                { tokenId: newTokenId, tokenNumber: tokenNumber, patientId: patientId, slotId: slotId }
            );
        }

        res.json({
            status: "success",
            message: "Token booked successfully",
            tokenId: newTokenId,
            tokenNumber: tokenNumber
        });

    } catch (err) {
        console.error("Book token error:", err.message); // Log message
        console.error("Full Error:", err); // Log full object
        // console.error("Query:", `
        //     INSERT INTO dbo.Tokens (DoctorId, PatientId, SlotId, TokenNumber, CreatedAt, Status, ForSomeoneElse, GuestName, GuestAge, GuestGender, GuestPhone, GuestEmail, Relationship)
        //     VALUES ('${doctorId}', '${patientId}', ${slotId}, ${tokenNumber}, SYSDATETIME(), 'Booked', ${forSomeoneElse ? 1 : 0}, '${guestName}', ${guestAge}, '${guestGender}', '${guestPhone}', '${guestEmail}', '${relationship}')
        // `);
        res.status(500).json({ status: "error", message: "Server error: " + err.message });
    }
});

// ---------------------------------------------------------
// RESCHEDULE ENDPOINT (Atomic Update)
// ---------------------------------------------------------
app.post('/api/navabharath/book/reschedule', async (req, res) => {
    const { doctorId, patientId, oldTokenId, newSlotId, forSomeoneElse, guestName, guestAge, guestGender, guestPhone, guestEmail, relationship } = req.body;

    if (!doctorId || !newSlotId || !oldTokenId) {
        return res.status(400).json({ status: "error", message: "Missing required fields" });
    }

    try {
        const pool = await getPool();

        // 1. GET OLD TOKEN DETAILS (To get old time)
        const oldTokenCheck = await pool.request()
            .input("TokenId", oldTokenId)
            .query(`
                SELECT t.TokenNumber, s.StartTime as OldStartTime, s.SlotDate as OldSlotDate
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE t.TokenId = @TokenId
            `);

        if (oldTokenCheck.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "Old token not found" });
        }
        const oldToken = oldTokenCheck.recordset[0];


        // 2. CHECK NEW SLOT (Existence, Active, Capacity)
        const newSlotCheck = await pool.request()
            .input("SlotId", newSlotId)
            .query("SELECT MaxTokens, IsActive, StartTime, DoctorId, SlotDate, SessionType FROM dbo.Slots WHERE SlotId = @SlotId");

        if (newSlotCheck.recordset.length === 0) {
            return res.status(404).json({ status: "error", message: "New slot not found" });
        }
        const newSlot = newSlotCheck.recordset[0];

        if (!newSlot.IsActive) {
            return res.status(400).json({ status: "error", message: "New slot is not active" });
        }

        const countRes = await pool.request()
            .input("SlotId", newSlotId)
            .query("SELECT COUNT(*) as Count FROM dbo.Tokens WHERE SlotId = @SlotId AND Status NOT IN ('Cancelled', 'Rescheduled')");

        if (countRes.recordset[0].Count >= newSlot.MaxTokens) {
            return res.status(400).json({ status: "error", message: "New slot is fully booked" });
        }


        // 3. GENERATE NEW TOKEN NUMBER
        const priorSlotsRes = await pool.request()
            .input("Did", doctorId)
            .input("Date", newSlot.SlotDate)
            .input("StartTime", newSlot.StartTime)
            .input("SessionType", newSlot.SessionType || 'Morning')
            .query("SELECT SUM(MaxTokens) as PriorSum FROM dbo.Slots WHERE DoctorId = @Did AND SlotDate = @Date AND SessionType = @SessionType AND StartTime < CAST(@StartTime AS TIME)");

        const priorSum = priorSlotsRes.recordset[0].PriorSum || 0;
        const newTokenNumber = priorSum + countRes.recordset[0].Count + 1;


        // 4. PERFORM ACTION: CANCEL OLD & BOOK NEW
        // We do this "atomically" in sequence (transaction would be better but simple sequence works here)

        // Cancel Old Token
        await pool.request()
            .input("TokenId", oldTokenId)
            .query("UPDATE dbo.Tokens SET Status = 'Cancelled' WHERE TokenId = @TokenId");

        // Insert New Token
        const insertRes = await pool.request()
            .input("DoctorId", doctorId)
            .input("PatientId", patientId || null)
            .input("SlotId", newSlotId)
            .input("TokenNumber", newTokenNumber)
            .input("Status", "Booked")
            .input("ForSomeoneElse", forSomeoneElse ? 1 : 0)
            .input("GuestName", guestName || null)
            .input("GuestAge", guestAge || null)
            .input("GuestGender", guestGender || null)
            .input("GuestPhone", guestPhone || null)
            .input("GuestEmail", guestEmail || null)
            .input("Relationship", relationship || null)
            .query(`
                INSERT INTO dbo.Tokens (DoctorId, PatientId, SlotId, TokenNumber, Status, ForSomeoneElse, GuestName, GuestAge, GuestGender, GuestPhone, GuestEmail, Relationship)
                OUTPUT INSERTED.TokenId
                VALUES (@DoctorId, @PatientId, @SlotId, @TokenNumber, @Status, @ForSomeoneElse, @GuestName, @GuestAge, @GuestGender, @GuestPhone, @GuestEmail, @Relationship)
            `);
        const newTokenId = insertRes.recordset[0].TokenId;


        // 5. SEND RESCHEDULE NOTIFICATIONS

        // Format Times
        const oldTimeStr = new Date(oldToken.OldStartTime).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true });
        const newTimeStr = new Date(newSlot.StartTime).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true });
        // const dateStr = new Date(newSlot.SlotDate).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

        // DOCTOR NOTIFICATION
        const notifTitle = "Token Rescheduled 🔄";
        const notifMsg = `Token #${oldToken.TokenNumber} rescheduled to ${newTimeStr} (was ${oldTimeStr}). New Token #${newTokenNumber}.`;

        await pool.request()
            .input("DocId", doctorId)
            .input("Title", notifTitle)
            .input("Message", notifMsg)
            .input("Type", "rescheduled") // Special type
            .query("INSERT INTO dbo.DoctorNotifications (DoctorId, Title, Message, Type) VALUES (@DocId, @Title, @Message, @Type)");

        // Send Push to Doctor
        const docRes = await pool.request().input("Did", doctorId).query("SELECT PushToken FROM dbo.Doctors WHERE DoctorId = @Did");
        if (docRes.recordset[0]?.PushToken) {
            await sendPushNotification(docRes.recordset[0].PushToken, notifTitle, notifMsg, { type: 'rescheduled', tokenId: newTokenId });
        }


        // PATIENT NOTIFICATION
        if (patientId) {
            const patMsg = `Your token has been rescheduled from ${oldTimeStr} to ${newTimeStr}. New Token: #${newTokenNumber}.`;
            await pool.request()
                .input("Pid", patientId)
                .input("Title", "Token Rescheduled")
                .input("Message", patMsg)
                .input("Type", "rescheduled")
                .query("INSERT INTO dbo.Notifications (PatientId, Title, Message, Type, IsRead, CreatedAt) VALUES (@Pid, @Title, @Message, @Type, 0, SYSDATETIME())");

            // Send Push to Patient
            const patRes = await pool.request().input("Pid", patientId).query("SELECT PushToken FROM dbo.Patients WHERE PatientId = @Pid");
            if (patRes.recordset[0]?.PushToken) {
                await sendPushNotification(patRes.recordset[0].PushToken, "Reschedule Successful ✅", patMsg, { type: 'rescheduled', tokenId: newTokenId });
            }
        }


        res.json({
            status: "success",
            message: "Token rescheduled successfully",
            newTokenId: newTokenId,
            newTokenNumber: newTokenNumber
        });


    } catch (err) {
        console.error("Reschedule error:", err);
        res.status(500).json({ status: "error", message: "Server error: " + err.message });
    }
});


// Catch-all 404
app.use((req, res) => {
    res.status(404).json({ status: "error", message: `Route ${req.method} ${req.url} not found` });
});

// Keep-alive loop
// Keep-alive loop (Consolidated)

// Use Azure's expected port 8080 as default
const PORT = process.env.PORT || 8080;

app.listen(PORT, '0.0.0.0', async () => {
    console.log(`Server is running on port ${PORT}`);

    // Test DB Connection on Startup
    try {
        console.log("Initializing Database Connection...");
        const pool = await getPool();
        console.log("✅ Database Connected Successfully!");

        // Ensure Schema
        await ensureTables(pool);
        console.log("✅ Database Schema Validated!");
    } catch (e) {
        console.error("❌ Critical: Database Connection Failed:", e);
        // We don't exit here so that /health check still passes, 
        // allowing you to debug via logs.
    }
});

// ---------------------------------------------------------
// AUTO-PENDING LOGIC & KEEP-ALIVE
// ---------------------------------------------------------
const processExpiredSlots = async () => {
    try {
        const pool = await getPool();
        const now = new Date();
        const currentTime = now.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

        // Update tokens where:
        // 1. Slot is for TODAY
        // 2. Slot End Time has passed
        // 3. Status is 'Booked'
        // 4. Set to 'Pending'

        // Debug Log: Check Times
        try {
            const timeCheck = await pool.request().query("SELECT CAST(SYSDATETIME() AS TIME) as DbTime, CAST(SYSDATETIME() AS DATE) as DbDate");
            if (timeCheck.recordset.length > 0) {
                const dbTime = timeCheck.recordset[0];
                const dbTimeStr = new Date(dbTime.DbTime).toISOString().split('T')[1].substring(0, 5);
                console.log(`[Auto-Pending] Node: ${currentTime} | DB: ${dbTimeStr}`);
            }
        } catch (e) { console.error("Time check error", e); }

        const updateResult = await pool.request()
            .input("CurrentTime", currentTime)
            .query(`
                UPDATE t
                SET t.Status = 'Pending'
                OUTPUT INSERTED.TokenId
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE s.SlotDate = CAST(SYSDATETIME() AS DATE)
                  AND t.Status = 'Booked'
                  AND CAST(s.EndTime AS TIME) < CAST(SYSDATETIME() AS TIME) -- Compare ONLY against DB Time
            `);

        if (updateResult.recordset.length > 0) {
            console.log(`[Auto-Pending] Moved ${updateResult.recordset.length} tokens to Pending.`);
        }

    } catch (err) {
        console.error("Auto-Pending Job Error:", err);
    }
};

// ---------------------------------------------------------
// NEW: End-of-Day Cleanup (Auto-Cancel leftovers)
// ---------------------------------------------------------
const processEndOfDayCleanup = async () => {
    try {
        const pool = await getPool();
        // Update tokens where:
        // 1. Slot Date is BEFORE Today (Old appointments)
        // 2. Status is NOT 'Completed' or 'Cancelled' (leftovers)
        // 3. Set to 'Cancelled'

        const cleanupResult = await pool.request()
            .query(`
                UPDATE t
                SET t.Status = 'Cancelled'
                OUTPUT INSERTED.TokenId
                FROM dbo.Tokens t
                JOIN dbo.Slots s ON t.SlotId = s.SlotId
                WHERE s.SlotDate < CAST(SYSDATETIME() AS DATE) 
                  AND t.Status NOT IN ('Completed', 'Cancelled')
            `);

        if (cleanupResult.recordset.length > 0) {
            console.log(`[End-Of-Day-Cleanup] Auto-cancelled ${cleanupResult.recordset.length} stale tokens.`);
        }
    } catch (err) {
        console.error("End-Of-Day Cleanup Error:", err);
    }
};

const BACKGROUND_JOB_INTERVAL = 60 * 1000; // 1 Minute

setInterval(() => {
    processExpiredSlots();
    processEndOfDayCleanup();
}, BACKGROUND_JOB_INTERVAL);
