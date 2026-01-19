import React, { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { navigate } from '../navigation/RootNavigation'; // Import navigate helper
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { registerForPushNotificationsAsync } from '../utils/NotificationService';
import { updateDoctorPushToken } from '../api';

import { Platform } from 'react-native';

export default function NotificationController() {
    const { doctor } = useDoctorAuth();

    useEffect(() => {
        // 1. Register and get token
        registerForPushNotificationsAsync().then(token => {
            if (token) {
                console.log("📲 DOCTOR APP PUSH TOKEN:", token);
            }
            if (token && doctor?.doctorId) {
                updateDoctorPushToken(doctor.doctorId, token, Platform.OS);
            }
        });

        // 2. Handle foreground notifications
        const subscription = Notifications.addNotificationReceivedListener(notification => {
            console.log("Doctor App Foreground Notification:", notification);
            // Refresh logic would go here if exposed by context
        });

        // 3. Handle interaction
        const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
            console.log("Doctor App Notification Tapped:", response);
            const data = response.notification.request.content.data;
            if (data?.click_action === "OPEN_APP") {
                // Simple navigation example
                if (data.status === 'Cancelled') {
                    navigate('Dashboard');
                }
            }
        });

        return () => {
            subscription.remove();
            responseSubscription.remove();
        };
    }, [doctor?.doctorId]);

    return null;
}
