// src/api.js

// Backend URL - Update based on where your backend is running
// If app runs in same laptop: "http://localhost:4000"
// Android emulator needs: "http://10.0.2.2:4000"
// Real phone in Wi-Fi: "http://YOUR_LAPTOP_IP:4000"
// OTA Trigger: Debugging Push Token (Add Logs)
// export const API_BASE_URL = "https://tokensboy-backend-b6duf4gndbazd2aw.eastus2-01.azurewebsites.net"; // Azure Production URL
export const API_BASE_URL = "http://192.168.29.228:8080"; // LAN IP for Device Access

export async function registerPatient(payload) {
    try {



        // Add timeout to detect connection issues
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout

        const res = await fetch(`${API_BASE_URL}/api/navabharath/patients/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);


        const data = await res.json();


        if (!res.ok || data.status !== "success") {
            throw new Error(data.message || "Registration failed");
        }
        return data;
    } catch (error) {
        console.error('❌ API Error:', error);

        if (error.name === 'AbortError') {
            throw new Error(`Connection timeout. Backend at ${API_BASE_URL} took too long to respond. Check if laptop and phone are on same WiFi.`);
        }

        if (error.message === 'Network request failed') {
            throw new Error(`Cannot connect to server at ${API_BASE_URL}. Ensure backend is running.`);
        }

        throw error;
    }
}

export async function loginPatient(phoneNumber) {
    try {



        // Add timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000); // 120s timeout

        const res = await fetch(`${API_BASE_URL}/api/navabharath/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber }),
            signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const data = await res.json();


        if (!res.ok || data.status !== "success") {
            throw new Error(data.message || "Login failed");
        }
        return data; // Returns { status, message, patientId, otp }
    } catch (error) {
        console.error('❌ Login Error:', error);

        if (error.name === 'AbortError') {
            throw new Error(`Connection timeout. Could not reach ${API_BASE_URL}. Check network connection.`);
        }

        if (error.message === 'Network request failed') {
            throw new Error(`Network request failed. Cannot connect to ${API_BASE_URL}.`);
        }

        throw error;
    }
}

export async function rescheduleToken(payload) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/navabharath/book/reschedule`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
            throw new Error(data.message || "Rescheduling failed");
        }
        return data;
    } catch (error) {
        console.error('❌ Reschedule Error:', error);
        throw error;
    }
}

export async function verifyPatientOtp(patientId, otp) {
    try {


        const res = await fetch(`${API_BASE_URL}/api/navabharath/auth/verify-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ patientId, otp }),
        });

        const data = await res.json();

        if (!res.ok || data.status !== "success") {
            throw new Error(data.message || "OTP verification failed");
        }
        return data;
    } catch (error) {
        console.error('❌ OTP Verification Error:', error);
        throw error;
    }
}


export async function updatePatientProfile(patientData) {
    try {

        const res = await fetch(`${API_BASE_URL}/api/navabharath/patients/update`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patientData),
        });

        const data = await res.json();
        if (!res.ok || data.status !== "success") {
            throw new Error(data.message || "Update failed");
        }
        return data;
    } catch (error) {
        console.error('❌ Update Error:', error);
        throw error;
    }
}


// src/api.js (patient app)

export async function getDoctorsForHome() {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/public/doctors`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load doctors");
    }
    return data.doctors; // array
}

export async function getSlots(doctorId, date, patientId) {
    let url = `${API_BASE_URL}/api/navabharath/slots?doctorId=${doctorId}&date=${date}`;
    if (patientId) {
        url += `&patientId=${patientId}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load slots");
    }
    return data; // Returns { slots: [], holiday: { ... } }
}

export async function bookToken(payload) {

    const res = await fetch(`${API_BASE_URL}/api/navabharath/tokens/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Booking failed");
    }
    return data;
}

export async function getQueueStatus(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/queue-status/${doctorId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load queue status");
    }
    return data.data; // Returns { currentToken, nextAvailableToken, estimatedWaitTime, totalInQueue, progressPercentage }
}


export async function getPatientTokens(patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/tokens/patient/${patientId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load tokens");
    }
    return data.tokens.map(t => {
        // Safe Date Parsing
        let dateStr = "N/A";
        if (t.SlotDate) {
            if (typeof t.SlotDate === 'string') dateStr = t.SlotDate.split('T')[0];
            else if (t.SlotDate instanceof Date) dateStr = t.SlotDate.toISOString().split('T')[0];
        }

        // Safe Time Parsing
        let timeStr = "N/A";
        if (t.StartTime) {
            // If it's a date object (rare for Time column but possible if driver converts)
            if (t.StartTime instanceof Date) timeStr = t.StartTime.toISOString().split('T')[1].slice(0, 5);
            else if (typeof t.StartTime === 'string') {
                if (t.StartTime.includes('T')) timeStr = t.StartTime.split('T')[1].slice(0, 5);
                else timeStr = t.StartTime.slice(0, 5);
            }
        }

        return {
            id: t.TokenId,
            tokenNumber: t.TokenNumber,
            status: t.Status,
            doctorName: t.DoctorName,
            clinic: t.ClinicName,
            date: dateStr,
            time: timeStr,
            doctorId: t.DoctorId
        };
    });
}

export async function getNotifications(patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/notifications/${patientId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load notifications");
    }
    return data.notifications.map(n => ({
        id: n.Id,
        title: n.Title,
        message: n.Message,
        type: n.Type?.toLowerCase(),
        isRead: n.IsRead,
        isNew: !n.IsRead, // Map IsRead to isNew logic if needed
        time: n.CreatedAt
    }));
}

export async function markNotificationsRead(patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/notifications/mark-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to mark read");
    }
    return data;
}

export async function markSingleNotificationRead(notificationId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/notifications/mark-single-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to mark notification as read");
    }
    return data;
}


export async function clearNotifications(patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/notifications/clear`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to clear notifications");
    }
    return data;
}

// Cancel Token
export async function cancelToken(tokenId, patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/token/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId, patientId }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to cancel token");
    }
    return data;
}

export async function getSavedPatients(patientId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/patient/saved-patients/${patientId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load saved patients");
    }
    return data.savedPatients;
}

export async function addSavedPatient(payload) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/patient/saved-patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to save patient");
    }
    return data;
}

export async function updatePushToken(patientId, token, platform) {
    console.log(`Sending Token to Backend: ${token} for Patient: ${patientId} Platform: ${platform}`);
    // Since backend code is removed/external, we assume this endpoint exists or will exist
    // If using Tokensboy-backend, ensure endpoint: /api/navabharath/patients/update-push-token
    try {
        const res = await fetch(`${API_BASE_URL}/api/navabharath/patients/update-push-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ patientId, token, platform }),
        });
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Failed to update push token", error);
        // Don't throw, just log. We don't want to break app flow for this.
    }
}
