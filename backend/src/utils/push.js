const { Expo } = require('expo-server-sdk');

// Create a new Expo SDK client
// optionally providing an access token if you have enabled push security
const expo = new Expo();

/**
 * Send push notifications to a list of tokens.
 * 
 * @param {string|string[]} pushTokens - Single token or array of tokens
 * @param {object} messageData - { title, body, data, channelId, click_action }
 */
async function sendPushNotification(pushTokens, { title, body, data = {}, channelId = 'default', sound = 'default' }) {
    if (!pushTokens) return;

    // Ensure tokens is an array
    const tokens = Array.isArray(pushTokens) ? pushTokens : [pushTokens];

    // Filter out invalid tokens
    const validTokens = tokens.filter(t => Expo.isExpoPushToken(t));

    if (validTokens.length === 0) {
        console.warn("No valid push tokens provided");
        return;
    }

    const messages = [];
    for (let pushToken of validTokens) {
        // Construct the message (see https://docs.expo.io/push-notifications/sending-notifications/)
        messages.push({
            to: pushToken,
            sound: sound,
            title: title || "New Notification",
            body: body || "You have a new update",
            channelId: channelId, // Required for Android 8+
            priority: 'high',
            data: {
                ...data,
                // Duplicate title/body in data for some background handlers if needed
                title: title,
                body: body,
                click_action: "OPEN_APP" // Custom action if needed
            },
            _displayInForeground: true, // Try to show even if app open
        });
    }

    // The Expo push notification service accepts batches of notifications so
    // that you don't need to send 1000 requests to send 1000 notifications.
    // We recommend you batch your notifications to reduce the number of requests
    // and to compress them (notifications with similar content will get
    // compressed).
    let chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (let chunk of chunks) {
        try {
            let ticketChunk = await expo.sendPushNotificationsAsync(chunk);
            console.log("Push Tickets:", ticketChunk);
            tickets.push(...ticketChunk);
        } catch (error) {
            console.error("Error sending push chunk:", error);
        }
    }

    // logic to process tickets and handle errors (e.g. DeviceNotRegistered) could go here
    // for now we just log them.
    return tickets;
}

module.exports = { sendPushNotification };
