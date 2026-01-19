import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from './src/navigation/AppNavigator';
import { QueueProvider } from './src/contexts/QueueContext';
import { AlertsProvider } from './src/contexts/AlertsContext';
import { ScheduleProvider } from './src/contexts/ScheduleContext';
import { DoctorAuthProvider } from "./src/contexts/DoctorAuthContext";
import { ClinicProvider } from "./src/contexts/ClinicContext";
import { PopupProvider } from "./src/contexts/PopupContext";
import ToastNotification from './src/components/ToastNotification';
import NotificationController from './src/components/NotificationController';
import * as Notifications from 'expo-notifications';


// 1. Configure Notification Handler (MUST be at module scope)
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

export default function App() {
    useEffect(() => {
        async function configureNotifications() {
            // 1. Configure Notification Handler


            // 2. Create High-Importance Notification Channel
            if (Platform.OS === 'android') {
                await Notifications.setNotificationChannelAsync('high_importance_channel', {
                    name: 'High Importance Notifications',
                    importance: Notifications.AndroidImportance.MAX,
                    vibrationPattern: [0, 250, 250, 250],
                    enableLights: true,
                    lightColor: '#FF231F7C',
                });
            }

            // 3. Handle Permissions
            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }
            if (finalStatus !== 'granted') {
                console.log('Permission not granted for notifications');
            }
        }



        configureNotifications();
    }, []);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <DoctorAuthProvider>
                    <ClinicProvider>
                        <QueueProvider>
                            <AlertsProvider>
                                <PopupProvider>
                                    <ScheduleProvider>
                                        <AppNavigator />
                                        <NotificationController />
                                        <ToastNotification />
                                    </ScheduleProvider>
                                </PopupProvider>
                            </AlertsProvider>
                        </QueueProvider>
                    </ClinicProvider>
                </DoctorAuthProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}