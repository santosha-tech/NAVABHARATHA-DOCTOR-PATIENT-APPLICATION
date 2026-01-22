import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from './src/navigation/AppNavigator';
import { UserProvider } from './src/context/UserContext';
import { LocalizationProvider } from './src/context/LocalizationContext';
import NotificationController from './src/components/NotificationController';
import ToastNotification from './src/components/ToastNotification';

import ErrorBoundary from './src/components/ErrorBoundary';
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
      try {
        // 1. Configure Notification Handler

        // 2. Create High-Importance Notification Channel
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('high_importance_channel', {
            name: 'High Importance Notifications',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            enableLights: true,
            lightColor: '#ff26237c',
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
      } catch (error) {
        console.log('Error configuring notifications (non-fatal):', error);
      }
    }

    configureNotifications();
  }, []);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <UserProvider>
            <LocalizationProvider>
              <AppNavigator />
              <NotificationController />
              <ToastNotification />
            </LocalizationProvider>
          </UserProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}