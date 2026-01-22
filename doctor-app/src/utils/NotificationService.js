import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// 1. Setup Notification Handler
// This controls how notifications behave when the app is FOREGROUNDED
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true, // Show notification even when app is open
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// 2. Register for Push Notifications
export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        // REQUIRED: Create a channel for Android 8+
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    if (Platform.OS === 'web') {
        console.log("Push notifications skipped on web.");
        return;
    }

    if (Device.isDevice) {
        try {
            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;

            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }

            if (finalStatus !== 'granted') {
                alert('Failed to get push token for push notification!');
                return;
            }

            // Get the Expo Push Token
            const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
            if (!projectId) {
                console.error("Project ID not found in Constants");
            }
            const tokenResponse = await Notifications.getExpoPushTokenAsync({
                projectId,
            });
            token = tokenResponse.data;
            console.log("Exponent Push Token Response:", JSON.stringify(tokenResponse));
            console.log("Extracted Token:", token);
        } catch (e) {
            console.error("Error fetching push token (likely due to Expo Go SDK 54+ limitations):", e);
            alert("Push Notifications not supported in standard Expo Go. Please use a Development Build.");
        }
    } else {
        alert('Must use physical device for Push Notifications');
    }

    return token;
}
