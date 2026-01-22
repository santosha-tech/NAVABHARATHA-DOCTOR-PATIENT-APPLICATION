// doctor_end/src/contexts/DoctorAuthContext.js

import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from 'react-native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    doctorLogin,
    getDoctorProfile,
    doctorResetPassword,

    registerClinic,
    updateDoctorProfile, // Import this
} from "../api";

const DoctorAuthContext = createContext(null);

export function DoctorAuthProvider({ children }) {
    const [userId, setUserId] = useState(null);
    const [doctor, setDoctor] = useState(null); // profile details
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Load saved login from storage on app start
    useEffect(() => {
        (async () => {
            try {
                const storedUserId = await AsyncStorage.getItem("doctorUserId");
                if (storedUserId) {
                    setUserId(storedUserId);

                    // Try to load cached profile
                    const cachedProfile = await AsyncStorage.getItem("doctorProfile");
                    if (cachedProfile) {
                        setDoctor(JSON.parse(cachedProfile));
                    }

                    // Use the normalized fetcher
                    await refreshProfile();
                }
            } catch (err) {

            } finally {
                setLoading(false);
            }
        })();
    }, []);

    // Login function
    const login = async (loginUserId, password) => {
        const result = await doctorLogin(loginUserId, password);
        // result: { userId, isTempPassword, doctorId, doctor }

        await AsyncStorage.setItem("doctorUserId", result.userId);
        setUserId(result.userId);

        if (result.doctor) {
            // result.doctor is typically PascalCase from DB. Normalize it.
            const raw = result.doctor;
            const normalizedDoctor = {
                ...raw, // keep original keys just in case
                name: raw.FullName,
                fullName: raw.FullName, // Dashboard expects fullName
                phoneNumber: raw.PhoneNumber,
                phoneNumber: raw.PhoneNumber,
                email: raw.Email,
                specialization: raw.Specialization,
                licenseNumber: raw.LicenseNumber,
                clinicName: raw.ClinicName,
                clinicAddress: raw.ClinicAddress,

                clinicAddress: raw.ClinicAddress,
                profilePhotoUrl: raw.ProfilePhotoUrl, // Map from DB

                // Check API response casing (PascalCase from DB usually)
                newBookings: raw.NewBookingsPref !== undefined ? raw.NewBookingsPref : true,
                patientArrivals: raw.PatientArrivalsPref !== undefined ? raw.PatientArrivalsPref : true,
                waitTimeAlerts: raw.WaitTimeAlertsPref !== undefined ? raw.WaitTimeAlertsPref : true,

                // Meta
                status: "success",
                userId: result.userId,
                doctorId: result.doctorId,
            };
            setDoctor(normalizedDoctor);
            AsyncStorage.setItem("doctorProfile", JSON.stringify(normalizedDoctor));

            // 🔥 REGISTER PUSH TOKEN AUTOMATICALLY 🔥
        } else if (result.doctorId) {
            // Getting profile creates a normalized object
            await refreshProfile();
        } else {
            // logged in but clinic not registered yet
            setDoctor(null);
        }

        return result;
    };

    const logout = async () => {
        await AsyncStorage.removeItem("doctorUserId");
        await AsyncStorage.removeItem("doctorProfile");
        setUserId(null);
        setDoctor(null);
    };

    const refreshProfile = async () => {
        const uid = userId || await AsyncStorage.getItem("doctorUserId");
        if (!uid) return;
        try {
            setError(null);
            const raw = await getDoctorProfile(uid);
            // raw is { DoctorId, FullName, ... } (PascalCase)

            const normalizedDoctor = {
                ...raw,
                name: raw.FullName,
                fullName: raw.FullName, // Dashboard expects fullName
                phoneNumber: raw.PhoneNumber,
                phoneNumber: raw.PhoneNumber,
                email: raw.Email,
                specialization: raw.Specialization,
                licenseNumber: raw.LicenseNumber,
                clinicName: raw.ClinicName,
                clinicAddress: raw.ClinicAddress,
                profilePhotoUrl: raw.ProfilePhotoUrl, // Map from DB

                // Important IDs for Context usage
                userId: raw.UserId,
                doctorId: raw.DoctorId,
            };
            setDoctor(normalizedDoctor);
            AsyncStorage.setItem("doctorProfile", JSON.stringify(normalizedDoctor));
        } catch (e) {
            // FIX: If doctor not found, it is NOT an error, just means we need to register
            if (e.message && e.message.includes("not found")) {
                console.log("Doctor profile not found (Expected for new users)");
                setDoctor(null);
                setError(null);
            } else {
                console.error("Failed to refresh profile:", e);
                setError(e.message || "Failed to load profile");
            }
        }
    };

    const updateProfile = async (updates) => {
        if (!userId && !doctor?.doctorId) return;

        // Optimistically update local state immediately
        setDoctor(prev => ({ ...prev, ...updates }));

        try {
            await updateDoctorProfile({
                userId,
                doctorId: doctor?.doctorId,
                ...updates // Send camelCase keys (newBookings, etc.) as backend expects them
            });

            // Re-fetch to ensure consistency
            await refreshProfile();
        } catch (error) {
            console.error("Update profile failed:", error);
            await refreshProfile(); // Revert on error
            throw error;
        }
    };

    // FIX: Optimized registration completion
    const completeRegistration = async (newDoctorData) => {
        // Create a temporary normalized object from the registration payload + result
        // The API returns { doctorId, status... } but not the full object potentially?
        // Actually, fetching profile is safer BUT slower.
        // Let's assume the user passed the full profile data they just submitted + the ID.

        // For now, let's just trigger a fast refresh which we know will succeed now.
        // Or even better, perform the refresh immediately and await it
        await refreshProfile();
    };

    const value = {
        userId,
        doctor,
        loading,
        error,
        login,
        logout,
        refreshProfile,
        doctorResetPassword,
        registerClinic,
        updateProfile,
        completeRegistration, // Expose this
    };

    return (
        <DoctorAuthContext.Provider value={value}>
            {children}
        </DoctorAuthContext.Provider>
    );
}

export function useDoctorAuth() {
    const ctx = useContext(DoctorAuthContext);
    if (!ctx) {
        throw new Error("useDoctorAuth must be used inside DoctorAuthProvider");
    }
    return ctx;
}
