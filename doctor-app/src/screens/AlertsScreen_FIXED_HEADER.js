import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import BottomNav from '../components/BottomNav';
import AppHeader from '../components/AppHeader';
import { useAlerts } from '../contexts/AlertsContext';

const AlertsScreen = ({ route, navigation }) => {
    const {
        doctorName = 'Dr. iopl',
        phoneNumber = '+91 9876543210',
        email = 'doctor@example.com',
        specialization = 'General Physician',
        licenseNumber = 'MCI-12345',
        clinicName = 'My Clinic',
        clinicAddress = '123, Health St, Wellness City',
        clinicStatus = 'open'
    } = route.params || {};

    const profileData = {
        name: doctorName,
        phoneNumber,
        email,
        specialization,
        licenseNumber,
        clinicName,
        clinicAddress
    };

    // Use alerts context
    const { notifications, unreadCount, markAsRead, markAllAsRead, broadcasts, addBroadcast, deleteBroadcast } = useAlerts();

    // Custom Message Modal State
    const [customMessageModalVisible, setCustomMessageModalVisible] = useState(false);
    const [sendTo, setSendTo] = useState('All waiting patients');
    const [customMessage, setCustomMessage] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const sendToOptions = [
        'All waiting patients',
        'Arrived patients only',
        'Waiting patients only',
        'Specific patient'
    ];

    const handleSendMessage = () => {
        if (customMessage.trim()) {
            const newBroadcast = {
                id: Date.now(),
                message: customMessage,
                recipient: `Send to ${sendTo.toLowerCase()}`
            };

            addBroadcast(newBroadcast);
            setCustomMessageModalVisible(false);
            setCustomMessage('');
            setSendTo('All waiting patients');
        } else {
            alert('Please enter a message');
        }
    };

    return (
        <ScreenWrapper>
            <AppHeader clinicStatus={clinicStatus} profileData={profileData} />

            {/* Fixed Page Header */}
            <View style={styles.fixedHeaderContainer}>
                <View style={styles.pageHeader}>
                    <View>
                        <Text style={styles.pageTitle}>Notifications</Text>
                        <Text style={styles.unreadText}>{unreadCount} unread notifications</Text>
                    </View>
                    <TouchableOpacity onPress={markAllAsRead}>
                        <Text style={styles.markAllRead}>Mark all as read</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.mainContent}>

                    {/* Notifications List */}
                    <View style={styles.notificationsContainer}>
                        {notifications.map((notification) => (
                            <TouchableOpacity
                                key={notification.id}
                                style={[
                                    styles.notificationItem,
                                    !notification.isRead && styles.notificationUnread
                                ]}
                                onPress={() => markAsRead(notification.id)}
                            >
                                <View style={[styles.iconContainer, { backgroundColor: notification.color + '20' }]}>
                                    <Text style={{ fontSize: 20 }}>{notification.icon}</Text>
                                </View>
                                <View style={styles.notificationContent}>
                                    <Text style={styles.notificationTitle}>{notification.title}</Text>
                                    <Text style={styles.notificationTime}>{notification.time}</Text>
                                </View>
                                {!notification.isRead && <View style={styles.unreadDot} />}
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Quick Broadcast Section */}
                    <View style={styles.broadcastSection}>
                        <Text style={styles.broadcastTitle}>Quick Broadcast</Text>

                        {broadcasts.map((item) => (
                            <View key={item.id} style={styles.broadcastItem}>
                                <View style={styles.broadcastContent}>
                                    <Text style={styles.broadcastMainText}>{item.message}</Text>
                                    <Text style={styles.broadcastSubText}>{item.recipient}</Text>
                                </View>
                                <TouchableOpacity
                                    onPress={() => deleteBroadcast(item.id)}
                                    style={styles.deleteButton}
                                >
                                    <Feather name="trash-2" size={18} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        ))}

                        <TouchableOpacity style={styles.customMessageButton} onPress={() => setCustomMessageModalVisible(true)}>
                            <Text style={styles.customMessageText}>Custom Message</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* Custom Message Modal */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={customMessageModalVisible}
                onRequestClose={() => setCustomMessageModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Custom Message</Text>
                            <TouchableOpacity onPress={() => setCustomMessageModalVisible(false)}>
                                <Feather name="x" size={20} color="#718096" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalBody}>
                            <View style={[styles.inputGroup, { zIndex: 10 }]}>
                                <Text style={styles.label}>Send To</Text>
                                <TouchableOpacity
                                    style={styles.dropdown}
                                    onPress={() => setShowDropdown(!showDropdown)}
                                >
                                    <Text style={styles.dropdownText}>{sendTo}</Text>
                                    <Feather name="chevron-down" size={20} color="#718096" />
                                </TouchableOpacity>

                                {showDropdown && (
                                    <View style={styles.dropdownMenu}>
                                        {sendToOptions.map((option, index) => (
                                            <TouchableOpacity
                                                key={index}
                                                style={[
                                                    styles.dropdownItem,
                                                    sendTo === option && styles.dropdownItemSelected,
                                                    index < sendToOptions.length - 1 && styles.dropdownItemBorder
                                                ]}
                                                onPress={() => {
                                                    setSendTo(option);
                                                    setShowDropdown(false);
                                                }}
                                            >
                                                <Text style={[
                                                    styles.dropdownItemText,
                                                    sendTo === option && styles.dropdownItemTextSelected
                                                ]}>
                                                    {option}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Your Message</Text>
                                <TextInput
                                    style={styles.messageInput}
                                    placeholder="Type your custom message here..."
                                    value={customMessage}
                                    onChangeText={setCustomMessage}
                                    multiline
                                    numberOfLines={5}
                                />
                                <Text style={styles.characterCount}>{customMessage.length} characters</Text>
                            </View>
                        </View>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={() => setCustomMessageModalVisible(false)}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.sendButton}
                                onPress={handleSendMessage}
                            >
                                <Text style={styles.sendButtonText}>Send Message</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <BottomNav
                activeTab="Alerts"
                navigation={navigation}
                profileData={profileData}
                clinicStatus={clinicStatus}
            />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    fixedHeaderContainer: {
        paddingHorizontal: 20,
        paddingTop: 20,
        backgroundColor: '#F7FAFC', // Match background
        zIndex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 80,
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingTop: 10, // Reduced top padding since header is outside
    },
    pageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#1A202C',
        marginBottom: 4,
    },
    unreadText: {
        fontSize: 14,
        color: '#718096',
    },
    markAllRead: {
        fontSize: 14,
        color: '#FF5500',
        fontWeight: '600',
    },
    notificationsContainer: {
        marginBottom: 24,
    },
    notificationItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    notificationUnread: {
        borderLeftWidth: 4,
        borderLeftColor: '#FF5500',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    notificationContent: {
        flex: 1,
    },
    notificationTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 4,
    },
    notificationTime: {
        fontSize: 12,
        color: '#718096',
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF5500',
        marginLeft: 8,
    },
    broadcastSection: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
    },
    broadcastTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 16,
    },
    broadcastItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F7FAFC',
    },
    broadcastContent: {
        flex: 1,
        marginRight: 12,
    },
    deleteButton: {
        padding: 8,
    },
    broadcastMainText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 4,
    },
    broadcastSubText: {
        fontSize: 12,
        color: '#718096',
    },
    customMessageButton: {
        backgroundColor: '#FF5500',
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 16,
    },
    customMessageText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F7FAFC',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#2D3748',
    },
    modalBody: {
        padding: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#4A5568',
        marginBottom: 8,
    },
    dropdown: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FF5500',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        backgroundColor: '#FFFFFF',
    },
    dropdownText: {
        fontSize: 14,
        color: '#2D3748',
    },
    dropdownMenu: {
        position: 'absolute',
        top: 70,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
        zIndex: 1000,
        overflow: 'hidden',
    },
    dropdownItem: {
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    dropdownItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#E8E8E8',
    },
    dropdownItemSelected: {
        backgroundColor: '#3B82F6',
    },
    dropdownItemText: {
        fontSize: 14,
        color: '#2D3748',
    },
    dropdownItemTextSelected: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    messageInput: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: '#2D3748',
        backgroundColor: '#F7FAFC',
        minHeight: 100,
        textAlignVertical: 'top',
    },
    characterCount: {
        fontSize: 12,
        color: '#718096',
        marginTop: 4,
    },
    modalFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#F7FAFC',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: '#F7FAFC',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: '#4A5568',
        fontSize: 15,
        fontWeight: '600',
    },
    sendButton: {
        flex: 1,
        backgroundColor: '#FF5500',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    sendButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
});

export default AlertsScreen;
