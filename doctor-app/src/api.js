// src/api.js (doctor app)

// OTA Trigger: Debugging Push Token (Add Logs)
// export const API_BASE_URL = "https://tokensboy-backend-b6duf4gndbazd2aw.eastus2-01.azurewebsites.net";
export const API_BASE_URL = "http://192.168.29.228:8080"; // LAN IP for Device Access

// already added earlier:
export async function testConnection() {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/health`);
    return res.json();
}

// 👉 NEW: Doctor login (User ID + Password)
export async function doctorLogin(userId, password) {


    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, password }),
    });



    const data = await res.json();


    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Login failed");
    }
    return data; // { status, message, userId, isTempPassword, doctorId, doctor }
}

// 👉 NEW: Reset password
export async function doctorResetPassword(userId, newPassword) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, newPassword }),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Reset password failed");
    }
    return data; // { status, message }
}

// 👉 NEW: Register clinic
export async function registerClinic(payload) {
    // payload will include userId, fullName, phoneNumber, email, specialization,
    // licenseNumber, clinicName, clinicAddress
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/register-clinic`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const text = await res.text();
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        console.error("Register Clinic Parse Error. Response:", text);
        throw new Error(`Server Error: ${text.substring(0, 100)}...`);
    }

    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Clinic registration failed");
    }
    return data; // { status, message, doctorId }
}

// 🔥 NEW: get doctor profile for Dashboard
export async function getDoctorProfile(userId) {
    const res = await fetch(
        `${API_BASE_URL}/api/navabharath/doctors/profile/${encodeURIComponent(userId)}`
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load doctor profile");
    }
    // Return only the inner doctor object, not the full wrapper
    return data.doctor;
}

// 🔥 NEW: Doctor Notifications
export async function getDoctorNotifications(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/${doctorId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to load notifications");
    return data.notifications;
}

export async function markDoctorNotificationsRead(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/mark-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to mark read");
    return data;
}

export async function clearDoctorNotifications(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/clear/${doctorId}`, {
        method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to clear notifications");
    return data;
}

// 🔥 NEW: Get Doctor Queue
export async function getDoctorQueue(doctorId, date, sortBy = 'time') {
    const res = await fetch(
        `${API_BASE_URL}/api/navabharath/doctor/queue?doctorId=${encodeURIComponent(doctorId)}&date=${date}&sortBy=${sortBy}`
    );

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load queue");
    }
    return data.queue || [];
}

// 🔥 NEW: Update Token Status (Mark Done / Cancel / In Room)
export async function updateTokenStatus(tokenId, status) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/update-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenId, status }),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to update status");
    }
    return data;
}

// 🔥 NEW: Schedule Management APIs

// Schedule Settings (Get & Update)
export async function getScheduleSettings(doctorId, date) {
    let url = `${API_BASE_URL}/api/navabharath/doctor/schedule/settings?doctorId=${doctorId}`;
    if (date) url += `&date=${date}`;

    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to load schedule settings");
    return data; // { settings, isOverride }
}

export async function updateClinicHours(payload) {
    // payload: { doctorId, morningStart..., date? }
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to update clinic hours");
    return data;
}

export async function updateBreaks(payload) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/breaks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to update breaks");
    return data;
}

export async function markHoliday(payload) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/holiday`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to mark holiday");
    return data; // returns { status, message, id }
}

export async function deleteHoliday(id) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/holiday/${id}`, {
        method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to delete holiday");
    return data;
}

export async function deleteHolidaysBatch(ids) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/holiday/batch-delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to batch delete holidays");
    return data;
}

export async function setOverride(payload) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to set override");
    return data;
}

export async function cancelOverride(doctorId, date) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/override`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId, date }),
    });
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to cancel override");
    return data;
}

// 🔥 NEW: Broadcast Message
export async function sendBroadcastMessage(doctorId, message) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/broadcast`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId, message }),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Broadcast failed");
    }
    return data; // { status: "success", count: N }
}

// 🔥 NEW: Notify Clinic Status
export async function notifyClinicStatus(doctorId, status) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/clinic-status/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId, status }),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to notify status");
    }
    return data; // { status: "success", count: N }
}

// 🔥 NEW: Update Doctor Profile (Settings)
export async function updateDoctorProfile(payload) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/update-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to update profile");
    }
    return data;
}

export async function getHolidays(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/schedule/holidays?doctorId=${doctorId}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") throw new Error(data.message || "Failed to fetch holidays");
    return data.holidays || [];
}



export async function updateDoctorPushToken(doctorId, token, platform) {
    console.log(`Sending Push Token to Backend: ${token} for Doctor: ${doctorId} Platform: ${platform}`);
    try {
        const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/update-push-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ doctorId, token, platform }),
        });
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Failed to update doctor push token", error);
    }
}

// 🔥 NEW: Get Reports & Analytics Stats
export async function getDoctorReports(doctorId) {
    const res = await fetch(`${API_BASE_URL}/api/navabharath/doctor/reports/stats?doctorId=${encodeURIComponent(doctorId)}`);
    const data = await res.json();
    if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Failed to load reports");
    }
    return data.data; // { daily, weekly, peak, wait }
}
