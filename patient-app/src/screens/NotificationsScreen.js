import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, FlatList, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { colors } from '../utils/colors';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useLocalization } from '../context/LocalizationContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Mock Data
import { useUser } from '../context/UserContext'; // Import useUser

// Helper for relative time
const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Just now';

    const seconds = Math.floor((new Date() - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " yr ago";

    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " mon ago";

    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";

    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hr ago";

    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " min ago";

    if (seconds < 10) return "Just now";

    return Math.floor(seconds) + " sec ago";
};

// Helper to get Icon and Color based on notification type/content
const getNotificationTypeStyle = (notification) => {
    // Check type, title, and message to ensure we catch the context
    const textToScan = [
        notification.type,
        notification.title,
        notification.message
    ].filter(Boolean).join(' ').toLowerCase();

    // 1) APPOINTMENT/TOKEN BOOKED (SUCCESS)
    if (textToScan.includes('booked') || textToScan.includes('confirmed') || textToScan.includes('success') || textToScan.includes('appointment')) {
        return {
            icon: 'calendar-check',
            lib: 'MaterialCommunityIcons',
            color: '#27AE60', // Green
            bg: '#E8F8F5' // Soft green tint
        };
    }

    // 1.5) TOKEN RESCHEDULED
    if (textToScan.includes('rescheduled') || textToScan.includes('reschedule')) {
        return {
            icon: 'calendar-sync',
            lib: 'MaterialCommunityIcons',
            color: '#F59E0B', // Amber/Orange
            bg: '#FFFBEB' // Soft amber tint
        };
    }

    // 2) TOKEN CANCELLED
    if (textToScan.includes('cancelled') || textToScan.includes('cancel')) {
        return {
            icon: 'calendar-remove',
            lib: 'MaterialCommunityIcons',
            color: '#C0392B', // Red
            bg: '#FDEDEC' // Soft red tint
        };
    }

    // 3) TOKEN SERVING (YOUR TURN)
    if (textToScan.includes('serving') || textToScan.includes('ready') || textToScan.includes('your turn') || textToScan.includes('started')) {
        return {
            icon: 'account-clock',
            lib: 'MaterialCommunityIcons',
            color: '#2980B9', // Blue
            bg: '#EBF5FB' // Soft blue tint
        };
    }

    // 4) TOKEN COMPLETED
    if (textToScan.includes('completed') || textToScan.includes('finished')) {
        return {
            icon: 'check-circle-outline',
            lib: 'MaterialCommunityIcons',
            color: '#27AE60', // Green
            bg: '#E8F8F5'
        };
    }

    // 5) TOKEN PENDING / MISSED
    if (textToScan.includes('pending') || textToScan.includes('missed') || textToScan.includes('passed') || textToScan.includes('delay')) {
        return {
            icon: 'clock-alert-outline',
            lib: 'MaterialCommunityIcons',
            color: '#E67E22', // Orange/Amber
            bg: '#FEF5E7' // Soft orange tint
        };
    }

    // 6) CLINIC STATUS (OPEN / PAUSED / CLOSED)
    if (textToScan.includes('clinic') || textToScan.includes('closed') || textToScan.includes('paused') || textToScan.includes('open')) {
        return {
            icon: 'hospital-building',
            lib: 'MaterialCommunityIcons',
            color: '#8E44AD', // Purple
            bg: '#F4ECF7' // Soft purple tint
        };
    }

    // 7) SYSTEM / GENERAL INFO (Default)
    return {
        icon: 'information-variant',
        lib: 'MaterialCommunityIcons',
        color: '#7F8C8D', // Grey
        bg: '#F2F3F4' // Neutral light tint
    };
};

const NotificationCard = ({ item, onPress }) => {
    const { t } = useLocalization();
    const style = getNotificationTypeStyle(item);

    const cardStyle = [
        styles.card,
        item.isNew && { borderColor: style.color, borderWidth: 1, backgroundColor: '#FAFAFA' }
    ];

    return (
        <TouchableOpacity
            style={cardStyle}
            onPress={() => onPress(item.id)}
            activeOpacity={0.7}
        >
            <View style={styles.cardHeader}>
                <View style={[styles.iconContainer, { backgroundColor: style.bg }]}>
                    {style.lib === 'MaterialCommunityIcons' ? (
                        <MaterialCommunityIcons name={style.icon} size={24} color={style.color} />
                    ) : (
                        <Ionicons name={style.icon} size={24} color={style.color} />
                    )}
                </View>
                <View style={styles.textContainer}>
                    <View style={styles.titleRow}>
                        <Text style={[styles.cardTitle, item.isNew && styles.boldTitle]}>{item.title}</Text>
                        {item.isNew && (
                            <View style={[styles.newBadge, { backgroundColor: style.bg, borderColor: style.color + '40' }]}>
                                <Text style={[styles.newBadgeText, { color: style.color }]}>{t('new')}</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.cardMessage}>{item.message}</Text>
                    <Text style={styles.timeText}>{formatTimeAgo(item.time)}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

export default function NotificationsScreen() {
    const { t } = useLocalization();
    const { notifications, markAllNotificationsAsRead, markSingleNotificationAsRead, clearAllNotifications } = useUser(); // Use UserContext
    const insets = useSafeAreaInsets();

    const unreadCount = notifications.filter(n => n.isNew).length;

    const handleNotificationPress = (notificationId) => {
        markSingleNotificationAsRead(notificationId);
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 15 }]}>
                <View style={styles.headerTop}>
                    <Text style={styles.headerTitle}>{t('notifications')}</Text>
                    {unreadCount > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{unreadCount}</Text>
                        </View>
                    )}
                </View>
                <Text style={styles.headerSubtitle}>{t('stayUpdated')}</Text>

                <View style={styles.subHeader}>
                    <Text style={styles.unreadText}>{unreadCount} {t('unreadNotifications')}</Text>
                    <TouchableOpacity onPress={markAllNotificationsAsRead}>
                        <Text style={styles.markReadText}>{t('markAllAsRead')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Clear All Button */}
                {notifications.length > 0 && (
                    <TouchableOpacity onPress={clearAllNotifications} style={styles.clearAllContainer}>
                        <Text style={styles.clearAllText}>Clear All</Text>
                        <Ionicons name="trash-outline" size={16} color="rgba(255,255,255,0.8)" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Notification List */}
            {notifications.length > 0 ? (
                <FlatList
                    data={notifications}
                    renderItem={({ item }) => <NotificationCard item={item} onPress={handleNotificationPress} />}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View style={styles.emptyContainer}>
                    <Ionicons name="notifications-off-outline" size={50} color="#CCC" />
                    <Text style={styles.emptyText}>{t('noNotifications')}</Text>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background, // Cream
    },
    header: {
        backgroundColor: colors.header, // Deep Teal
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        marginBottom: 10,
    },
    clearAllContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        marginTop: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    clearAllText: {
        color: colors.textWhite,
        fontSize: 12,
        marginRight: 4,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 5,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.textWhite,
    },
    badge: {
        backgroundColor: colors.secondary, // Gold
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeText: {
        color: colors.textMain, // Dark text on gold
        fontWeight: 'bold',
        fontSize: 12,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
        marginBottom: 15,
    },
    subHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    unreadText: {
        color: 'rgba(255, 255, 255, 0.9)',
        fontSize: 14,
    },
    markReadText: {
        color: colors.secondary, // Gold
        fontWeight: '600',
        fontSize: 14,
        textDecorationLine: 'underline',
    },
    listContent: {
        padding: 20,
    },
    card: {
        backgroundColor: colors.cardBackground,
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        flex: 1,
    },
    boldTitle: {
        fontWeight: 'bold',
        color: colors.textMain,
    },
    newBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 12,
        marginLeft: 8,
        borderWidth: 1,
    },
    newBadgeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    cardMessage: {
        fontSize: 14,
        color: colors.textBody,
        marginBottom: 8,
        lineHeight: 20,
    },
    timeText: {
        fontSize: 12,
        color: colors.textMuted,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyText: {
        fontSize: 16,
        color: colors.textMuted,
        marginTop: 16,
        fontWeight: '500',
    },
});
