const { Expo } = require('expo-server-sdk');

// Create a new Expo SDK client
// optionally providing an access token if you have enabled push security
const expo = new Expo({ accessToken: process.env.EXPO_ACCESS_TOKEN });

// Example: Send a notification to a specific token
// In your real app, 'somePushToken' would come from your Database (Users/Doctors table)
const sendPushNotification = async (somePushToken, title, message, data = {}) => {
    // Check that all your push tokens appear to be valid Expo push tokens
    if (!Expo.isExpoPushToken(somePushToken)) {
        console.error(`Push token ${somePushToken} is not a valid Expo push token`);
        return;
    }

    // Create the messages that you want to send to clients
    const messages = [];
    messages.push({
        to: somePushToken,
        sound: 'default',
        title: title,
        body: message,
        data: data,
        android: {
            channelId: 'default', // MUST match the channel created in NotificationService.js
        }
    });

    // The Expo push notification service accepts batches of notifications so
    // that you don't need to send 1000 requests to send 1000 notifications.
    // We recommend you batch your notifications to reduce the number of requests
    // and to compress them (notifications with similar content will get
    // compressed).
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    // Send the chunks to the Expo push notification service. There are
    // different strategies you could use. A simple one is to send one chunk at a
    // time, which nicely aligns with more complex strategies that drive sending
    // concurrently.
    for (let chunk of chunks) {
        try {
            const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
            console.log('Tickets:', ticketChunk);
            tickets.push(...ticketChunk);
            // NOTE: If a ticket contains an error code in ticket.details.error, you
            // must handle it appropriately. The error codes are listed in the Expo
            // documentation:
            // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
        } catch (error) {
            console.error(error);
        }
    }
};

// --- USAGE EXAMPLE ---
// Replace this token with one printed in your console (starts with ExponentPushToken[...])
const MY_TOKEN = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';

sendPushNotification(
    MY_TOKEN,
    "Hello from Backend! 🚀",
    "This notification works even if the app is closed.",
    { customId: 123 }
);
