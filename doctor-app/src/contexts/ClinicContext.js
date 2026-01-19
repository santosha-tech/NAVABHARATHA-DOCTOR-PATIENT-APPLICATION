// src/contexts/ClinicContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDoctorAuth } from './DoctorAuthContext';

const ClinicContext = createContext();

export const useClinic = () => {
    const context = useContext(ClinicContext);
    if (!context) {
        throw new Error('useClinic must be used within ClinicProvider');
    }
    return context;
};

const STORAGE_KEY = '@clinic_info';

export const ClinicProvider = ({ children }) => {
    const { doctor, userId, updateProfile } = useDoctorAuth();

    const [clinicInfo, setClinicInfo] = useState({
        doctorName: '',
        phoneNumber: '',
        email: '',
        specialization: '',
        licenseNumber: '',
        clinicName: '',
        clinicAddress: '',
        clinicStatus: 'open',
    });
    const [profilePhoto, setProfilePhotoState] = useState(null);
    const [isInitialized, setIsInitialized] = useState(false);

    // Load saved clinic info and profile photo when doctor changes
    useEffect(() => {
        (async () => {
            try {
                const stored = await AsyncStorage.getItem(STORAGE_KEY);
                if (stored) {
                    const parsed = JSON.parse(stored);
                    setClinicInfo(prev => ({ ...prev, ...parsed }));
                }

                // Load profile photo for current doctor
                if (userId) {
                    const photoKey = `@profile_photo_${userId}`;
                    const photoUri = await AsyncStorage.getItem(photoKey);

                    // Fix: Check for stale blob/file URIs that cause ERR_FILE_NOT_FOUND and clear them
                    if (photoUri && (photoUri.startsWith('blob:') || photoUri.startsWith('file:'))) {

                        setProfilePhotoState(null);
                        await AsyncStorage.removeItem(photoKey);
                    } else {
                        setProfilePhotoState(photoUri);
                    }
                } else {
                    // No user logged in, clear photo
                    setProfilePhotoState(null);
                }
            } catch (err) {

            } finally {
                setIsInitialized(true);
            }
        })();
    }, [userId]); // Re-run when userId changes (login/logout)

    // Sync clinic info with doctor data from auth context
    useEffect(() => {
        if (doctor) {
            const updatedInfo = {
                doctorName: doctor.fullName || doctor.name || '',
                phoneNumber: doctor.phoneNumber || '',
                email: doctor.email || '',
                specialization: doctor.specialization || '',
                licenseNumber: doctor.licenseNumber || '',
                clinicName: doctor.clinicName || '',
                clinicAddress: doctor.clinicAddress || '',
                clinicStatus: clinicInfo.clinicStatus || 'open',
            };
            setClinicInfo(updatedInfo);
            // Save to AsyncStorage
            AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedInfo)).catch(() => { });

            // Sync Profile Photo if available from backend
            if (doctor.profilePhotoUrl) {
                setProfilePhotoState(doctor.profilePhotoUrl);
                // Also save to local storage for offline access
                AsyncStorage.setItem(`@profile_photo_${userId}`, doctor.profilePhotoUrl).catch(console.error);
            }
        }
    }, [doctor]);

    // Initialize clinic info from registration/login data (one-time)
    const initializeClinicInfo = (data) => {
        setClinicInfo(prev => ({
            ...prev,
            ...data,
        }));
        // Also persist to AsyncStorage
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...clinicInfo, ...data })).catch(() => { });
    };

    // Update clinic info (for edits in Settings)
    const updateClinicInfo = async (updates) => {
        const newInfo = { ...clinicInfo, ...updates };
        setClinicInfo(newInfo);
        // Persist to AsyncStorage
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newInfo)).catch(() => { });

        // Sync with Backend
        try {
            await updateProfile(updates);
        } catch (error) {
            console.error("Failed to sync clinic info to backend:", error);
        }
    };

    const setProfilePhoto = async (uri) => {
        if (!userId) {

            return;
        }

        setProfilePhotoState(uri);
        const photoKey = `@profile_photo_${userId}`;

        if (uri === null || uri === undefined) {
            // Remove photo
            AsyncStorage.removeItem(photoKey).catch(() => { });
        } else {
            // Save photo to AsyncStorage
            AsyncStorage.setItem(photoKey, uri).catch(() => { });

            // Update Backend if it's a base64 string (new upload)
            if (uri.startsWith('data:image')) {
                try {
                    await updateProfile({ profileImage: uri });

                } catch (error) {
                    console.error("Failed to update profile photo on server:", error);
                }
            }
        }
    };

    const setClinicStatus = (status) => {
        setClinicInfo(prev => ({ ...prev, clinicStatus: status }));
        // Save to AsyncStorage
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...clinicInfo, clinicStatus: status })).catch(() => { });

    };

    // Build profileData object for components
    const profileData = {
        name: clinicInfo.doctorName,
        phoneNumber: clinicInfo.phoneNumber,
        email: clinicInfo.email,
        specialization: clinicInfo.specialization,
        licenseNumber: clinicInfo.licenseNumber,
        clinicName: clinicInfo.clinicName,
        clinicAddress: clinicInfo.clinicAddress,
    };

    const value = {
        clinicInfo,
        profileData,
        clinicStatus: clinicInfo.clinicStatus,
        setClinicStatus,
        isInitialized,
        initializeClinicInfo,
        updateClinicInfo,
        profilePhoto,
        setProfilePhoto,
    };

    return (
        <ClinicContext.Provider value={value}>
            {children}
        </ClinicContext.Provider>
    );
};

export default ClinicContext;
