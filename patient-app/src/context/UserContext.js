
import React, { createContext, useState, useContext, useRef, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// import { Alert } from 'react-native';

import { registerPatient, verifyPatientOtp, loginPatient, getPatientTokens, getNotifications, markNotificationsRead, markSingleNotificationRead, clearNotifications, cancelToken as apiCancelToken, getSavedPatients as apiGetSavedPatients, addSavedPatient as apiAddSavedPatient, updatePatientProfile, updatePushToken as apiUpdatePushToken } from '../api';
import { registerForPushNotificationsAsync } from "../utils/NotificationService";
import { Platform } from 'react-native';

const UserContext = createContext();

export const useUser = () => {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
};

export const UserProvider = ({ children }) => {
    const [userData, setUserData] = useState({
        name: '',
        patientId: '',
        phone: '',
        email: '',
        age: '',
        gender: '',
        language: 'English',
        isAuthenticated: false, // Added auth state
        language: 'English',
        isAuthenticated: false,
        delayNotices: true,      // Default true
        promotionalUpdates: false // Default false
    });
    const [isLoading, setIsLoading] = useState(true); // Added loading state

    // Persistence Effect
    useEffect(() => {
        const loadSession = async () => {
            try {
                const session = await AsyncStorage.getItem('userSession');
                if (session) {
                    const parsed = JSON.parse(session);
                    if (parsed.patientId) {
                        // FIX: Ensure isAuthenticated is true if patientId exists
                        if (!parsed.isAuthenticated) {
                            parsed.isAuthenticated = true;
                        }
                        setUserData(parsed);
                        refreshUserData(parsed.patientId);
                    } else {
                        setUserData(parsed);
                    }
                }
            } catch (e) {
                console.error("Failed to load session", e);
            } finally {
                setIsLoading(false); // Ensure loading stops
            }
        };
        loadSession();
    }, []);

    const [tempUserData, setTempUserData] = useState(null); // Store signup data temporarily
    const [savedPatients, setSavedPatients] = useState([]); // Store saved patients for booking
    const [notifications, setNotifications] = useState([]); // Store notifications

    const [bookedTokens, setBookedTokens] = useState([]); // Store all booked tokens

    // Toast State
    const [toast, setToast] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info'
    });

    const showToast = (title, message, type = 'info') => {
        setToast({ visible: true, title, message, type });
    };

    const hideToast = () => {
        setToast(prev => ({ ...prev, visible: false }));
    };

    // Ref to track the last seen notification ID to prevent duplicate alerts
    const maxNotificationIdRef = useRef(null);

    const updateUserData = async (newData) => {
        setUserData(prevData => {
            const updated = { ...prevData, ...newData };
            AsyncStorage.setItem('userSession', JSON.stringify(updated)).catch(e => console.error("Save session failed", e));

            // Sync with backend if patientId exists
            if (updated.patientId) {
                updatePatientProfile({
                    patientId: updated.patientId,
                    ...newData
                }).catch(err => {
                    console.error("Failed to sync profile update to backend", err);
                    // Optionally revert state or show toast
                    showToast("Sync Error", "Failed to save settings to server", "error");
                });
            }

            return updated;
        });
    };

    // Add a new notification
    const addNotification = (notification) => {
        const newNotification = {
            id: Date.now().toString(),
            time: 'Just now', // You might want to format this properly
            isNew: true,
            timestamp: Date.now(), // For sorting or precise time
            ...notification
        };
        setNotifications(prev => [newNotification, ...prev]);
    };


    // Mark all as read
    const markAllNotificationsAsRead = async () => {
        // Optimistic update
        setNotifications(prev => prev.map(n => ({ ...n, isNew: false })));
        try {
            if (userData.patientId) {
                await markNotificationsRead(userData.patientId);
            }
        } catch (error) {
            console.error("Mark read failed", error);
        }
    };

    // Mark single notification as read
    const markSingleNotificationAsRead = async (notificationId) => {
        // Optimistic update
        setNotifications(prev => prev.map(n =>
            n.id === notificationId ? { ...n, isNew: false } : n
        ));
        try {
            await markSingleNotificationRead(notificationId);
        } catch (error) {
            console.error("Mark single notification read failed", error);
        }
    };


    // Clear all notifications
    const clearAllNotifications = async () => {
        // Optimistic update
        setNotifications([]);
        try {
            if (userData.patientId) {
                await clearNotifications(userData.patientId);
            }
        } catch (error) {
            console.error("Clear notifications failed", error);
        }
    };


    // Add a booked token
    const addBookedToken = (token) => {
        const newToken = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            ...token
        };
        setBookedTokens(prev => [newToken, ...prev]);
    };


    // Real API Calls
    const sendLoginOtp = async (phoneNumber) => {
        try {
            const res = await loginPatient(phoneNumber);
            // res = { status: "success", message: "OTP sent", patientId, otp }
            // Store temp data needed for verification
            setTempUserData({ phoneNumber, patientId: res.patientId });
            return { success: true, message: res.message };
        } catch (error) {
            console.error("Login Error", error);
            return { success: false, message: error.message };
        }
    };

    const signUp = async (details) => {
        try {
            const res = await registerPatient(details);
            // res = { status: "success", patientId, otp }
            setTempUserData({ ...details, patientId: res.patientId });
            return { success: true, patientId: res.patientId };
        } catch (error) {
            console.error("Signup Error", error);
            return { success: false, message: error.message };
        }
    };



    const verifyOtp = async (otp) => {
        try {
            if (!tempUserData?.patientId) {
                throw new Error("Missing patient ID for verification");
            }
            const res = await verifyPatientOtp(tempUserData.patientId, otp);
            // res = { status: "success", patientId, fullName, phoneNumber ... }

            const newSession = {
                name: res.fullName,
                patientId: res.patientId,
                phone: res.phoneNumber,
                email: res.email,
                age: res.age,
                gender: res.gender,
                profileImage: res.profileImage,
                isAuthenticated: true,
                language: 'English',
                delayNotices: res.DelayNotices !== undefined ? res.DelayNotices : true,
                promotionalUpdates: res.PromotionalUpdates !== undefined ? res.PromotionalUpdates : false,
            };

            setUserData(newSession);
            await AsyncStorage.setItem('userSession', JSON.stringify(newSession));
            setTempUserData(null);

            // Trigger initial fetch
            refreshUserData(res.patientId);

            // 🔥 REGISTER PUSH TOKEN AUTOMATICALLY 🔥
            try {
                const token = await registerForPushNotificationsAsync();
                console.log("Got push token:", token);
                if (token && res.patientId) {
                    await apiUpdatePushToken(res.patientId, token, Platform.OS);
                }
            } catch (err) {
                console.error("Failed to register push token after login", err);
            }

            return { success: true };
        } catch (error) {
            console.error("Verify OTP Error", error);
            return { success: false, message: error.message };
        }
    };

    const logout = async () => {
        try {
            // 1. Clear Storage
            await AsyncStorage.removeItem('userSession');

            // 2. Reset State
            setUserData({
                name: '',
                patientId: '',
                phone: '',
                email: '',
                age: '',
                gender: '',
                language: 'English',
                isAuthenticated: false,
                delayNotices: true,
                promotionalUpdates: false
            });
            setNotifications([]);
            setBookedTokens([]);
            setSavedPatients([]);

            // 3. Clear Refs
            maxNotificationIdRef.current = null;

        } catch (e) {
            console.error("Logout failed", e);
        }
    };

    const refreshUserData = async (patientId) => {
        if (!patientId) {
            return;
        }
        try {
            const [tokens, notifs] = await Promise.all([
                getPatientTokens(patientId),
                getNotifications(patientId)
            ]);
            setBookedTokens(tokens);
            setNotifications(notifs);

            // Logic to trigger Alert for NEW notifications
            if (notifs.length > 0) {
                // Find max ID in current batch
                const currentMaxId = Math.max(...notifs.map(n => n.id));

                // If this is the FIRST load, just sync the ref, don't alert
                if (maxNotificationIdRef.current === null) {
                    maxNotificationIdRef.current = currentMaxId;
                }
                // If we found a newer ID than what we have seen before
                else if (currentMaxId > maxNotificationIdRef.current) {
                    // Find the specific new notifications
                    const newItems = notifs.filter(n => n.id > maxNotificationIdRef.current);

                    // Alert for the newest one (or multiple)
                    if (newItems.length > 0) {
                        const newest = newItems[0]; // Just show one to avoid spam
                        // Alert.alert("Token Update 🔔", newest.message);
                        showToast("Token Update 🔔", newest.message, "info");

                        // Update ref
                        maxNotificationIdRef.current = currentMaxId;
                    }
                }
            } else {
                // No notifications, if ref is null set to 0
                if (maxNotificationIdRef.current === null) {
                    maxNotificationIdRef.current = 0;
                }
            }

        } catch (error) {
            // Error refreshing data
        }
    };

    const refreshSavedPatients = async (patientId) => {
        try {
            const saved = await apiGetSavedPatients(patientId);
            setSavedPatients(saved);
        } catch (error) {
            console.error("Failed to load saved patients", error);
        }
    };

    // Polling Effect
    React.useEffect(() => {
        let interval;
        if (userData.isAuthenticated && userData.patientId) {
            refreshUserData(userData.patientId);
            refreshSavedPatients(userData.patientId);
            interval = setInterval(() => {
                refreshUserData(userData.patientId);
            }, 10000); // Poll every 10 seconds (reduced from 5s to minimize re-renders)
        }
        return () => clearfix(interval);
    }, [userData.isAuthenticated, userData.patientId]);

    // Cleanup helper
    const clearfix = (i) => i && clearInterval(i);


    // Add a saved patient
    const addSavedPatient = async (patientData) => {
        try {
            // Optimistic update
            const newPatient = {
                id: 'patient-' + Date.now(), // Temp ID
                ...patientData,
            };
            setSavedPatients(prev => [newPatient, ...prev]);

            // Call API
            await apiAddSavedPatient({
                patientId: userData.patientId,
                guestName: patientData.fullName,
                guestAge: patientData.age,
                guestGender: patientData.gender,
                guestPhone: patientData.phoneNumber,
                relationship: patientData.relationship
            });

            // Refresh to get real IDs
            refreshSavedPatients(userData.patientId);

        } catch (error) {
            console.error("Failed to save patient", error);
            showToast("Error", "Failed to save patient", "error");
        }
    };

    // Get all saved patients
    const getSavedPatients = () => {
        return savedPatients;
    };

    // Update Push Token Wrapper
    const updatePushToken = async (token, platform) => {
        if (userData?.patientId) {
            await apiUpdatePushToken(userData.patientId, token, platform);
        }
    };

    // Derived State for Badges
    const activeTokensCount = bookedTokens.filter(t => t.status === 'Waiting' || t.status === 'Serving').length;
    const unreadNotificationsCount = notifications.filter(n => n.isNew).length;

    return (
        <UserContext.Provider value={{
            userData,
            updateUserData,
            updatePushToken, // Exported
            signUp,
            verifyOtp,
            logout, // Exported
            sendLoginOtp,
            tempUserData,
            addSavedPatient,
            getSavedPatients,
            savedPatients,
            notifications,
            addNotification,

            markAllNotificationsAsRead,
            markSingleNotificationAsRead,
            clearAllNotifications, // Export
            bookedTokens,
            addBookedToken,
            cancelToken: async (tokenId) => {
                try {
                    await apiCancelToken(tokenId, userData.patientId);
                    showToast('Token Cancelled', 'Your token has been cancelled successfully.', 'success');
                    await refreshUserData(userData.patientId);
                } catch (error) {
                    console.error("Cancel context error:", error);
                    showToast('Error', 'Failed to cancel token.', 'error');
                    throw error;
                }
            },

            refreshUserData, // Export if needed
            toast,
            showToast,
            hideToast,
            activeTokensCount,
            unreadNotificationsCount,
            isLoading // Export loading state
        }}>
            {children}
        </UserContext.Provider>
    );
};
