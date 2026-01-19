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

    if (Device.isDevice) {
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
        // We try/catch because sometimes projectId is missing in config
        try {
            const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
            token = (await Notifications.getExpoPushTokenAsync({
                projectId,
            })).data;
            console.log("EXPONENT_PUSH_TOKEN:", token);
            console.log(token); // Raw output
        } catch (e) {
            console.error("Error fetching push token", e);
        }
    } else {
        alert('Must use physical device for Push Notifications');
    }

    return token;
}
