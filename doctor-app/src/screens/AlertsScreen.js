import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, RefreshControl, Image } from 'react-native';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { usePopup } from '../contexts/PopupContext';
import ScreenWrapper from '../components/ScreenWrapper';
import BottomNav from '../components/BottomNav';
import AppHeader from '../components/AppHeader';
import SwipeNavigator from '../components/SwipeNavigator';
import { useAlerts } from '../contexts/AlertsContext';
import { Swipeable } from 'react-native-gesture-handler';
import { sendBroadcastMessage } from '../api';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { colors } from '../utils/colors';

// Helper to safely format time
const formatNotificationTime = (timeString) => {
    if (!timeString) return 'Just now';
    try {
        const date = new Date(timeString);
        // Check for invalid date
        if (isNaN(date.getTime())) return 'Just now';
        return date.toLocaleString();
    } catch (e) {
        return 'Just now';
    }
};

// Helper to get Icon and Color based on notification type
// Helper to get Icon and Color based on notification type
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

const AlertsScreen = ({ navigation }) => {
    const { notifications, unreadCount, markAsRead, markAllAsRead, clearAllNotifications, deleteNotification, refreshNotifications, showToast } = useAlerts();
    const { showPopup } = usePopup();
    const { doctor } = useDoctorAuth();

    useFocusEffect(
        useCallback(() => {
            if (refreshNotifications) refreshNotifications();
        }, [])
    );

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        if (refreshNotifications) await refreshNotifications();
        setRefreshing(false);
    }, [refreshNotifications]);

    // --- Broadcast State ---
    const [customMessageModalVisible, setCustomMessageModalVisible] = useState(false);
    const [messageLoading, setMessageLoading] = useState(false);
    const [customMessage, setCustomMessage] = useState('');

    const handleQuickBroadcast = async (msg) => {
        if (!doctor?.doctorId) return;

        showPopup(
            "Confirm Broadcast",
            `Send "${msg}" to all waiting patients?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Send",
                    onPress: async () => {
                        setMessageLoading(true);
                        try {
                            const res = await sendBroadcastMessage(doctor.doctorId, msg);
                            showToast('Broadcast Sent', `Sent to ${res.count} patients.`, 'success');
                        } catch (error) {
                            console.error("Broadcast failed:", error);
                            showToast('Error', 'Failed to send broadcast.', 'error');
                        } finally {
                            setMessageLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const handleSendMessage = async () => {
        if (customMessage.trim()) {
            await handleQuickBroadcast(customMessage);
            setCustomMessageModalVisible(false);
            setCustomMessage('');
        } else {
            alert('Please enter a message');
        }
    };

    // --- Swipe Actions ---
    const renderRightActions = (id) => (
        <View style={styles.rightActionContainer}>
            <View style={styles.deleteAction}>
                <Feather name="trash-2" size={24} color="#FFF" />
                <Text style={styles.actionText}>Delete</Text>
            </View>
        </View>
    );

    const renderLeftActions = (id) => (
        <View style={styles.leftActionContainer}>
            <View style={styles.readAction}>
                <Feather name="check" size={24} color="#FFF" />
                <Text style={styles.actionText}>Read</Text>
            </View>
        </View>
    );

    const handleSwipeRight = (id) => {
        markAsRead(id);
    };

    const handleSwipeLeft = (id) => {
        showPopup(
            "Delete Notification",
            "Are you sure you want to delete this notification?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => deleteNotification(id) }
            ]
        );
    };

    const confirmClearAll = () => {
        if (notifications.length === 0) return;
        showPopup(
            "Clear All",
            "Are you sure you want to delete all notifications?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Clear All", style: "destructive", onPress: clearAllNotifications }
            ]
        );
    };

    const confirmMarkAllRead = () => {
        if (unreadCount === 0) return;
        showPopup(
            "Mark All Read",
            "Mark all notifications as read?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Confirm", onPress: markAllAsRead }
            ]
        );
    };


    return (
        <ScreenWrapper>
            <View style={{ flex: 1, backgroundColor: colors.lightPrimary }}>
                <AppHeader title="Notifications" />

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                    }
                >
                    {/* Broadcast Section */}
                    <View style={styles.broadcastSection}>
                        <Text style={styles.sectionHeader}>Quick Actions</Text>
                        <View style={styles.broadcastRow}>
                            <TouchableOpacity style={styles.broadcastBtn} onPress={() => handleQuickBroadcast("Running 10 mins late")}>
                                <MaterialCommunityIcons name="clock-alert-outline" size={20} color="#FFF" />
                                <Text style={styles.broadcastBtnText}>10m Late</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.broadcastBtn, { backgroundColor: '#F59E0B' }]} onPress={() => handleQuickBroadcast("Emergency - Clinic Closed")}>
                                <MaterialCommunityIcons name="hospital-box-outline" size={20} color="#FFF" />
                                <Text style={styles.broadcastBtnText}>Emergency</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.broadcastBtn, { backgroundColor: '#3B82F6' }]} onPress={() => setCustomMessageModalVisible(true)}>
                                <MaterialCommunityIcons name="message-text-outline" size={20} color="#FFF" />
                                <Text style={styles.broadcastBtnText}>Custom</Text>
                            </TouchableOpacity>
                        </View>
                    </View>


                    {/* Header Actions */}
                    <View style={styles.listHeader}>
                        <Text style={styles.listTitle}>
                            Alerts {unreadCount > 0 && <Text style={{ color: colors.primary }}>({unreadCount})</Text>}
                        </Text>
                        <View style={styles.headerBtns}>
                            {unreadCount > 0 && (
                                <TouchableOpacity onPress={confirmMarkAllRead}>
                                    <Text style={styles.headerActionText}>Mark all read</Text>
                                </TouchableOpacity>
                            )}
                            {notifications.length > 0 && (
                                <TouchableOpacity onPress={confirmClearAll} style={{ marginLeft: 16 }}>
                                    <Text style={[styles.headerActionText, { color: '#EF4444' }]}>Clear all</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Notifications List */}
                    {notifications.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Image source={require('../../assets/logo.png')} style={{ width: 80, height: 80, opacity: 0.5, marginBottom: 16 }} resizeMode="contain" />
                            <Text style={styles.emptyTitle}>You're all caught up!</Text>
                            <Text style={styles.emptySub}>No new alerts for now.</Text>
                        </View>
                    ) : (
                        <View style={styles.listContainer}>
                            {notifications.map((item) => {
                                const style = getNotificationTypeStyle(item);
                                return (
                                    <Swipeable
                                        key={item.id}
                                        renderRightActions={() => renderRightActions(item.id)} // Delete (Right Swipe)
                                        renderLeftActions={() => !item.isRead ? renderLeftActions(item.id) : null} // Read (Left Swipe)
                                        onSwipeableRightOpen={() => handleSwipeLeft(item.id)}
                                        onSwipeableLeftOpen={() => handleSwipeRight(item.id)}
                                    >
                                        <TouchableOpacity
                                            style={[
                                                styles.card,
                                                !item.isRead && { borderColor: style.color, borderWidth: 1 } // Use type color for border
                                                // Unread also gets "new" badge below
                                            ]}
                                            onPress={() => markAsRead(item.id)}
                                            activeOpacity={0.7}
                                        >
                                            <View style={[styles.cardHeader, { flexDirection: 'row', alignItems: 'flex-start' }]}>
                                                <View style={[styles.iconContainer, { backgroundColor: style.bg }]}>
                                                    <MaterialCommunityIcons name={style.icon} size={24} color={style.color} />
                                                </View>
                                                <View style={styles.textContainer}>
                                                    <View style={styles.titleRow}>
                                                        <Text style={[styles.cardTitle, !item.isRead && styles.boldTitle]}>{item.title}</Text>
                                                        {!item.isRead && (
                                                            <View style={[styles.newBadge, { backgroundColor: style.bg, borderColor: style.color + '40' }]}>
                                                                <Text style={[styles.newBadgeText, { color: style.color }]}>New</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                    <Text style={styles.cardMessage}>{item.message}</Text>
                                                    <Text style={styles.timeText}>
                                                        {formatNotificationTime(item.time)}
                                                    </Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    </Swipeable>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>

                {/* Custom Message Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={customMessageModalVisible}
                    onRequestClose={() => setCustomMessageModalVisible(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Broadcast Message</Text>
                                <TouchableOpacity onPress={() => setCustomMessageModalVisible(false)}>
                                    <Feather name="x" size={22} color="#6B7280" />
                                </TouchableOpacity>
                            </View>
                            <View style={{ padding: 20 }}>
                                <Text style={styles.label}>Message to Patients</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Clinic will open at 10:30 AM today."
                                    value={customMessage}
                                    onChangeText={setCustomMessage}
                                    multiline
                                    numberOfLines={4}
                                />
                                <TouchableOpacity
                                    style={styles.sendBtn}
                                    onPress={handleSendMessage}
                                    disabled={messageLoading}
                                >
                                    <Text style={styles.sendBtnText}>{messageLoading ? "Sending..." : "Send Broadcast"}</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
            <BottomNav activeTab="Alerts" navigation={navigation} />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: 100,
    },
    broadcastSection: {
        backgroundColor: colors.lightPrimary,
        padding: 20,
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    sectionHeader: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMuted,
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    broadcastRow: {
        flexDirection: 'row',
        gap: 10,
    },
    broadcastBtn: {
        flex: 1,
        backgroundColor: colors.primary, // Teal
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 4,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    broadcastBtnText: {
        color: colors.textWhite,
        fontSize: 12,
        fontWeight: '600',
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    listTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textMain,
    },
    headerBtns: {
        flexDirection: 'row',
    },
    headerActionText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    listContainer: {
        paddingHorizontal: 20,
    },
    card: {
        backgroundColor: colors.cardBackground, // White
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
    // cardUnread is dynamic now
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
    // Swipe Styles
    rightActionContainer: {
        marginBottom: 12,
        width: 80,
    },
    deleteAction: {
        flex: 1,
        backgroundColor: colors.error,
        justifyContent: 'center',
        alignItems: 'center',
        borderTopRightRadius: 16,
        borderBottomRightRadius: 16,
        marginLeft: -16, // Overlap visual fix if needed
    },
    leftActionContainer: {
        marginBottom: 12,
        width: 80,
    },
    readAction: {
        flex: 1,
        backgroundColor: colors.success,
        justifyContent: 'center',
        alignItems: 'center',
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
        marginRight: -16,
    },
    actionText: {
        color: colors.textWhite,
        fontSize: 12,
        fontWeight: '600',
        marginTop: 4,
    },
    // Empty State
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 8,
    },
    emptySub: {
        fontSize: 14,
        color: colors.textMuted,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.cardBackground,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        minHeight: 300,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 12,
        padding: 12,
        backgroundColor: colors.inputBackground,
        fontSize: 15,
        textAlignVertical: 'top',
        marginBottom: 20,
        color: colors.textMain,
    },
    sendBtn: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    sendBtnText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default AlertsScreen;
