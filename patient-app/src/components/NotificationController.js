import React, { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { navigate } from '../navigation/RootNavigation'; // Import navigate helper
import { registerForPushNotificationsAsync } from '../utils/NotificationService';
import { useUser } from '../context/UserContext';
import { Platform } from 'react-native';

const NotificationController = () => {
    const { userData, updatePushToken } = useUser();

    useEffect(() => {
        const setupNotifications = async () => {
            try {
                // Defensive Check: Ensure function exists
                if (typeof registerForPushNotificationsAsync !== 'function') {
                    console.warn("registerForPushNotificationsAsync is not a function");
                    return;
                }

                // 1. Register for push token
                const token = await registerForPushNotificationsAsync();

                if (token && userData?.patientId) {
                    // Update token in backend if user is logged in
                    if (typeof updatePushToken === 'function') {
                        updatePushToken(token, Platform.OS);
                    } else {
                        console.warn("updatePushToken function is undefined in Context");
                    }
                }
            } catch (error) {
                console.error("Error setting up notifications:", error);
                // Don't crash the app for notification errors
            }
        };

        setupNotifications();

        // 2. Listen for FOREGROUND notifications (Display Alert)
        // 2. Listen for FOREGROUND notifications (Display Alert)
        let notificationListener = null;
        try {
            if (Notifications.addNotificationReceivedListener) {
                notificationListener = Notifications.addNotificationReceivedListener(notification => {
                    console.log("Foreground Notification:", notification);
                });
            }
        } catch (e) {
            console.warn("Failed to add notification received listener", e);
        }

        // 3. Listen for NOTIFICATION TAPS (Deep Linking)
        let responseListener = null;
        try {
            if (Notifications.addNotificationResponseReceivedListener) {
                responseListener = Notifications.addNotificationResponseReceivedListener(response => {
                    console.log("Notification Tapped:", response);
                    try {
                        const data = response.notification.request.content.data;
                        if (data?.click_action === "OPEN_APP") {
                            if (data.status === 'Cancelled') {
                                navigate('Dashboard');
                            }
                        }
                    } catch (err) {
                        console.error("Error handling notification tap:", err);
                    }
                });
            }
        } catch (e) {
            console.warn("Failed to add notification response listener", e);
        }

        return () => {
            try {
                if (notificationListener) {
                    if (notificationListener.remove) {
                        notificationListener.remove();
                    } else if (Notifications.removeNotificationSubscription) {
                        Notifications.removeNotificationSubscription(notificationListener);
                    }
                }
                if (responseListener) {
                    if (responseListener.remove) {
                        responseListener.remove();
                    } else if (Notifications.removeNotificationSubscription) {
                        Notifications.removeNotificationSubscription(responseListener);
                    }
                }
            } catch (e) {
                console.warn("Failed to remove notification subscriptions", e);
            }
        };
    }, [userData?.patientId]);

    return null; // Logic only component
}

export default NotificationController;
