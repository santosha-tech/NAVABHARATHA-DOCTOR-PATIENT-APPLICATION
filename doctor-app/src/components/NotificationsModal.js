import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAlerts } from '../contexts/AlertsContext';

const NotificationsModal = ({ visible, onClose }) => {
    const { notifications, markAsRead, markAllAsRead, clearNotifications, fetchNotifications } = useAlerts();

    // Sort by time (newest first)
    // Assuming notifications are already sorted by backend, but safe to filter or rely on default
    const sortedNotifications = notifications;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.title}>Notifications</Text>
                            <Text style={styles.subtitle}>{notifications.filter(n => !n.isRead).length} unread</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Feather name="x" size={24} color="#718096" />
                        </TouchableOpacity>
                    </View>

                    {/* Actions Row */}
                    <View style={styles.actionsRow}>
                        <TouchableOpacity onPress={markAllAsRead} style={styles.actionButton}>
                            <Text style={styles.actionText}>Mark all read</Text>
                        </TouchableOpacity>

                        {/* Clear Button (Optional) */}
                        {/* <TouchableOpacity onPress={clearNotifications} style={styles.actionButton}>
                            <Text style={[styles.actionText, {color: '#E53E3E'}]}>Clear all</Text>
                         </TouchableOpacity> */}
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {sortedNotifications.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Feather name="bell-off" size={48} color="#CBD5E0" />
                                <Text style={styles.emptyText}>No notifications</Text>
                            </View>
                        ) : (
                            sortedNotifications.map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[styles.notificationItem, !item.isRead && styles.unreadItem]}
                                    onPress={() => markAsRead(item.id)}
                                >
                                    <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                                        <Text style={{ fontSize: 20 }}>{item.icon}</Text>
                                    </View>
                                    <View style={styles.contentContainer}>
                                        <View style={styles.topRow}>
                                            <Text style={styles.notifTitle}>{item.title}</Text>
                                            <Text style={styles.timeText}>{item.time}</Text>
                                        </View>
                                        <Text style={styles.messageText}>{item.message}</Text>
                                    </View>
                                    {!item.isRead && <View style={styles.dot} />}
                                </TouchableOpacity>
                            ))
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: 'white',
        borderRadius: 20,
        width: '100%',
        maxHeight: '80%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#EDF2F7',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#2D3748',
    },
    subtitle: {
        fontSize: 14,
        color: '#718096',
        marginTop: 2,
    },
    closeButton: {
        padding: 5,
    },
    actionsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F7FAFC',
    },
    actionButton: {
        marginLeft: 15,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#3B82F6',
    },
    scrollContent: {
        padding: 0,
    },
    emptyState: {
        padding: 50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        marginTop: 15,
        color: '#A0AEC0',
        fontSize: 16,
    },
    notificationItem: {
        flexDirection: 'row',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#EDF2F7',
        alignItems: 'flex-start',
    },
    unreadItem: {
        backgroundColor: '#EBF8FF',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    contentContainer: {
        flex: 1,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    notifTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2D3748',
        flex: 1,
    },
    timeText: {
        fontSize: 12,
        color: '#A0AEC0',
        marginLeft: 8,
    },
    messageText: {
        fontSize: 14,
        color: '#4A5568',
        lineHeight: 20,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#3B82F6',
        marginTop: 6,
        marginLeft: 8,
    },
});

export default NotificationsModal;
