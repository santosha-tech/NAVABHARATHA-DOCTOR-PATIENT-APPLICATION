import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Platform, Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import ScreenWrapper from '../components/ScreenWrapper';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import DatePickerDropdown from '../components/DatePickerDropdown';
import ProfileModal from '../components/ProfileModal';
import SwipeNavigator from '../components/SwipeNavigator';
import { useQueue } from '../contexts/QueueContext';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { useClinic } from '../contexts/ClinicContext';
import { getDoctorQueue, notifyClinicStatus } from '../api';
import { useAlerts } from '../contexts/AlertsContext';
import { usePopup } from '../contexts/PopupContext';
import { colors } from '../utils/colors';
// import * as Notifications from 'expo-notifications';

// Configure Notification Handler
// Notifications.setNotificationHandler({
//     handleNotification: async () => ({
//         shouldShowAlert: true,
//         shouldPlaySound: true,
//         shouldSetBadge: false,
//     }),
// });

const DashboardScreen = ({ navigation }) => {
    const isFocused = useIsFocused();
    const { doctor, loading, error, refreshProfile, logout } = useDoctorAuth();
    const { clinicStatus, setClinicStatus } = useClinic();
    const { addNotification } = useAlerts();
    const { showPopup } = usePopup();
    const [profileModalVisible, setProfileModalVisible] = useState(false);

    // Date State
    const todayStr = new Date().toISOString().split('T')[0];
    const [selectedDate, setSelectedDate] = useState(todayStr);

    const [queueData, setQueueData] = useState([]);
    const [stats, setStats] = useState({ total: 0, waiting: 0, completed: 0, cancelled: 0 });
    const [loadingQueue, setLoadingQueue] = useState(false);

    // Notification Logic State
    const previousTokenCount = useRef(0);
    const isFirstLoad = useRef(true);

    useEffect(() => {
        if (isFocused) {
            refreshProfile(); // Ensure latest data when screen mounts
            fetchQueue(); // Should use selectedDate

            // Start Polling (every 10 seconds)
            // Polling should primarily check TODAY's queue for live updates.
            // If viewing past/future, polling is less critical but maybe useful for future updates.
            const interval = setInterval(fetchQueue, 10000);
            return () => clearInterval(interval);
        }
    }, [isFocused, selectedDate]); // Add selectedDate dependency

    // Auto-logout on "Doctor not found" error (Invalid Session)
    useEffect(() => {
        if (error && error.includes("Doctor not found")) {
            // Invalid session (likely different DB), force logout
            logout();
            navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
            });
        }
    }, [error]);

    // Helper to format time safely
    const formatTime = (timeStr) => {
        if (!timeStr) return '--:--';
        if (timeStr.includes('T')) {
            return timeStr.split('T')[1].slice(0, 5);
        }
        if (timeStr.includes(':')) {
            return timeStr.slice(0, 5);
        }
        return timeStr;
    };

    const fetchQueue = async () => {
        if (!doctor?.doctorId) return;
        try {
            // Only show loading spinner on first explicit load, not background polling
            if (isFirstLoad.current) {
                setLoadingQueue(true);
            }

            // Use selectedDate instead of hardcoded 'today'
            const data = await getDoctorQueue(doctor.doctorId, selectedDate, 'latest');

            // Check for new bookings - ONLY if today
            const isToday = selectedDate === new Date().toISOString().split('T')[0];
            if (isToday) {
                checkForNewBookings(data);
            }

            setQueueData(data);

            // Calculate stats - Total should exclude Cancelled/Rescheduled
            const activeTokens = data.filter(t => t.Status !== 'Cancelled' && t.Status !== 'Rescheduled');
            const total = activeTokens.length;
            const waiting = data.filter(t => t.Status === 'Booked' || t.Status === 'Waiting' || t.Status === 'Pending').length;
            const completed = data.filter(t => t.Status === 'Completed').length;
            const cancelled = data.filter(t => t.Status === 'Cancelled' || t.Status === 'Rescheduled').length;

            setStats({ total, waiting, completed, cancelled });

            isFirstLoad.current = false;
        } catch (error) {
            console.error("Error fetching queue:", error);
        } finally {
            setLoadingQueue(false);
        }
    };

    const checkForNewBookings = async (newData) => {
        const currentCount = newData.length;

        // If not first load and count increased
        if (!isFirstLoad.current && currentCount > previousTokenCount.current) {
            const newTokens = newData.slice(previousTokenCount.current);
            const latestToken = newTokens[newTokens.length - 1]; // Get the last added one

            if (latestToken) {
                if (Platform.OS !== 'web') {
                    // Trigger custom Toast via Context + Persist Notification
                    addNotification({
                        title: "New Booking!",
                        message: `Patient (${latestToken.DisplayName || 'Guest'}) has just booked.`,
                        type: 'info',
                        icon: '🎟️'
                    });
                }
            }
        }
        previousTokenCount.current = currentCount;
    };

    const handleNotifyStatus = async (status, message) => {
        if (!doctor?.doctorId) return;
        try {
            const res = await notifyClinicStatus(doctor.doctorId, status);
            // Alert.alert("Patients Notified", `${message} (${res.count} patients notified)`); 
            // Better to use custom notification context or simple Toast
            if (Platform.OS !== 'web') {
                showPopup("Success", `Status updated: ${status}. ${res.count} patients notified.`);
            }
        } catch (e) {
            console.error(e);
            showPopup("Notification Error", "Failed to notify patients");
        }
    };

    const handleStartClinic = async () => {
        setClinicStatus('open');
        await handleNotifyStatus('open', "Clinic started.");

    };

    const handlePauseClinic = async () => {
        setClinicStatus('paused');
        await handleNotifyStatus('paused', "Clinic paused.");

    };

    const handleCloseClinic = async () => {
        setClinicStatus('closed');
        await handleNotifyStatus('closed', "Clinic closed.");

    };

    // Get profile data from ClinicContext (includes any edits from Settings)
    const { profileData, initializeClinicInfo, profilePhoto } = useClinic();

    // Initialize clinic info from doctor profile on first load
    useEffect(() => {
        if (doctor) {
            initializeClinicInfo({
                doctorName: doctor.fullName || 'Dr. User',
                phoneNumber: doctor.phoneNumber || '+91 9876543210',
                email: doctor.email || 'doctor@example.com',
                specialization: doctor.specialization || 'General Physician',
                licenseNumber: doctor.licenseNumber || '',
                clinicName: doctor.clinicName || 'My Clinic',
                clinicAddress: doctor.clinicAddress || '123, Health St, Wellness City',
            });
        }
    }, [doctor]);
    const getUserInitial = () => {
        if (profileData && profileData.name) {
            return profileData.name.charAt(0).toUpperCase();
        }
        return 'D'; // Default to 'D' for Doctor
    };


    if (error) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F7FAFC', padding: 20 }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#EF4444', marginBottom: 10 }}>Connection Failed</Text>
                <Text style={{ fontSize: 14, color: '#4A5568', textAlign: 'center', marginBottom: 20 }}>{error}</Text>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                        style={{ backgroundColor: '#EF4444', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 }}
                        onPress={() => {
                            logout();
                            navigation.reset({
                                index: 0,
                                routes: [{ name: 'Welcome' }],
                            });
                        }}
                    >
                        <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Logout</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={{ backgroundColor: colors.buttonPrimary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 }}
                        onPress={refreshProfile}
                    >
                        <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Retry</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (loading || !doctor) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 16, fontSize: 16, color: '#4A5568' }}>Loading your clinic...</Text>
            </View>
        );
    }

    return (
        <ScreenWrapper>
            <SwipeNavigator currentScreen="Dashboard" navigation={navigation}>
                <View style={{ flex: 1 }}>
                    <View style={styles.headerContainer}>
                        <View style={styles.logoContainer}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={styles.logoImage}
                                resizeMode="contain"
                            />
                        </View>
                        <View style={styles.headerRight}>
                            <View style={[
                                styles.statusBadge,
                                clinicStatus === 'open' && styles.statusBadgeOpen,
                                clinicStatus === 'paused' && styles.statusBadgePaused,
                                clinicStatus === 'closed' && styles.statusBadgeClosed
                            ]}>
                                <Text style={styles.statusText}>
                                    {clinicStatus === 'open' ? 'Clinic Open' : clinicStatus === 'paused' ? 'Clinic Paused' : 'Clinic Closed'}
                                </Text>
                            </View>
                            <TouchableOpacity style={styles.profileIcon} onPress={() => setProfileModalVisible(true)}>
                                {profilePhoto ? (
                                    <Image source={{ uri: profilePhoto }} style={styles.profileIconImage} />
                                ) : (
                                    <Text style={styles.profileIconText}>{getUserInitial()}</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        <View style={styles.mainContent}>

                            {/* Welcome Section */}
                            <Text style={styles.welcomeText}>Welcome, {doctor.fullName}!</Text>

                            {/* Date Picker - Below name, aligned right */}
                            <View style={styles.datePickerContainer}>
                                <DatePickerDropdown
                                    selectedDate={selectedDate}
                                    onSelectDate={setSelectedDate}
                                />
                            </View>

                            <Text style={styles.overviewText}>Here's your clinic overview</Text>

                            {/* Statistics Cards */}
                            <View style={styles.statsContainer}>
                                <TouchableOpacity
                                    style={[styles.statCard, styles.statCardOrange]}
                                    onPress={() => navigation.navigate('Queue', { date: selectedDate, filter: 'All' })}
                                >
                                    <Text style={styles.statLabel}>Total Appointments</Text>
                                    <Text style={styles.statValue}>{stats.total}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.statCard, styles.statCardBlue]}
                                    onPress={() => navigation.navigate('Queue', { date: selectedDate, filter: 'Waiting' })}
                                >
                                    <Text style={styles.statLabel}>Waiting</Text>
                                    <Text style={styles.statValue}>{stats.waiting}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.statCard, styles.statCardGreen]}
                                    onPress={() => navigation.navigate('Queue', { date: selectedDate, filter: 'Completed' })}
                                >
                                    <Text style={styles.statLabel}>Completed</Text>
                                    <Text style={styles.statValue}>{stats.completed}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.statCard, styles.statCardRed]}
                                    onPress={() => navigation.navigate('Queue', { date: selectedDate, filter: 'Cancelled' })}
                                >
                                    <Text style={styles.statLabel}>Cancelled</Text>
                                    <Text style={styles.statValue}>{stats.cancelled}</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Quick Actions */}
                            <View style={styles.quickActionsContainer}>
                                <Text style={styles.sectionTitle}>Quick Actions</Text>
                                <View style={styles.actionsRow}>
                                    <TouchableOpacity
                                        style={[
                                            styles.actionButton,
                                            clinicStatus === 'open' ? styles.actionButtonActive : styles.actionButtonStart
                                        ]}
                                        onPress={handleStartClinic}
                                    >
                                        <Text style={styles.actionIcon}>▶</Text>
                                        <Text style={styles.actionText}>Start Clinic</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[
                                            styles.actionButton,
                                            clinicStatus === 'paused' ? styles.actionButtonActive : styles.actionButtonPause
                                        ]}
                                        onPress={handlePauseClinic}
                                    >
                                        <Text style={styles.actionIcon}>⏸</Text>
                                        <Text style={styles.actionText}>Pause</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[
                                            styles.actionButton,
                                            clinicStatus === 'closed' ? styles.actionButtonActive : styles.actionButtonClose
                                        ]}
                                        onPress={handleCloseClinic}
                                    >
                                        <Text style={styles.actionIcon}>⊗</Text>
                                        <Text style={styles.actionText}>Close Clinic</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Today's Schedule */}
                            <View style={styles.scheduleContainer}>
                                <View style={styles.scheduleHeader}>
                                    <Text style={styles.sectionTitle}>
                                        {selectedDate === todayStr ? "Today's Schedule" : "Schedule"}
                                    </Text>
                                    <TouchableOpacity onPress={() => navigation.navigate('Queue')}>
                                        <Text style={styles.viewAllText}>View All</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.scheduleList}>
                                    {queueData.length === 0 ? (
                                        <View style={styles.emptySchedule}>
                                            <Text style={styles.emptyScheduleText}>No bookings for this date</Text>
                                            <Text style={styles.emptyScheduleSubtext}>Patients will appear here when they book appointments</Text>
                                        </View>
                                    ) : (
                                        queueData.slice(0, 3).map((item) => (
                                            <View key={item.TokenId || item.TokenNumber} style={styles.scheduleItem}>
                                                <View style={styles.tokenBadge}>
                                                    <Text style={styles.tokenText}>{item.TokenNumber}</Text>
                                                </View>
                                                <View style={styles.patientInfo}>
                                                    <Text style={styles.patientName}>{item.DisplayName || 'Guest'}</Text>
                                                    <Text style={styles.patientTime}>{formatTime(item.StartTime)}</Text>
                                                </View>
                                                <View style={[
                                                    styles.statusPill,
                                                    item.Status === 'InRoom' && styles.statusInRoom,
                                                    item.Status === 'Booked' && styles.statusWaiting, // 'Booked' usually means waiting
                                                    item.Status === 'Completed' && styles.statusDone,
                                                ]}>
                                                    <Text style={styles.statusPillText}>{item.Status}</Text>
                                                </View>
                                            </View>
                                        ))
                                    )}
                                </View>
                            </View>

                        </View>
                    </ScrollView>
                </View>
            </SwipeNavigator>

            {/* Bottom Navigation - Outside SwipeNavigator so it stays fixed */}
            <BottomNav activeTab="Dashboard" navigation={navigation} />

            <ProfileModal
                visible={profileModalVisible}
                onClose={() => setProfileModalVisible(false)}
                data={profileData}
            />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: colors.background, // Cream
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white, // Optional: box around logo
        borderRadius: 8,
        padding: 4,
    },
    logoImage: {
        width: 40,
        height: 40,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    datePickerContainer: {
        alignItems: 'flex-start',
        alignSelf: 'flex-end',
        marginBottom: 15,
        paddingRight: 10,
    },
    statusBadge: {
        backgroundColor: colors.inputBackground,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statusBadgeOpen: {
        backgroundColor: colors.success + '20', // Light green
        borderColor: colors.success,
    },
    statusBadgePaused: {
        backgroundColor: colors.secondary + '20', // Light Gold
        borderColor: colors.secondary,
    },
    statusBadgeClosed: {
        backgroundColor: colors.error + '20', // Light Red
        borderColor: colors.error,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMain,
    },
    profileIcon: {
        width: 36,
        height: 36,
        backgroundColor: colors.primary, // Teal
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.secondary, // Gold border
    },
    profileIconText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textWhite,
    },
    profileIconImage: {
        width: 36,
        height: 36,
        borderRadius: 18,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 80,
        backgroundColor: colors.lightPrimary, // Very Light Teal (User Request)
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    welcomeText: {
        fontSize: 28,
        fontWeight: '700',
        color: colors.textMain, // Deep Teal
        marginBottom: 4,
    },
    overviewText: {
        fontSize: 15,
        color: colors.textBody,
        marginBottom: 24,
    },
    statsContainer: {
        gap: 12,
        marginBottom: 24,
    },
    statCard: {
        backgroundColor: colors.cardBackground,
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderLeftWidth: 4,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    statCardOrange: {
        borderLeftColor: colors.secondary, // Gold (Total)
    },
    statCardBlue: {
        borderLeftColor: colors.primary, // Teal (Waiting)
    },
    statCardGreen: {
        borderLeftColor: colors.success, // Green (Completed)
    },
    statCardRed: {
        borderLeftColor: colors.error, // Red (Cancelled)
    },
    statLabel: {
        fontSize: 14,
        color: colors.textMuted,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
    },
    quickActionsContainer: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 12,
    },
    actionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    actionButton: {
        flex: 1,
        backgroundColor: colors.cardBackground,
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        borderWidth: 2,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderColor: colors.border,
    },
    actionButtonStart: {
        borderColor: colors.border,
    },
    actionButtonPause: {
        borderColor: colors.border,
    },
    actionButtonClose: {
        borderColor: colors.border,
    },
    actionButtonActive: {
        borderWidth: 3,
        borderColor: colors.primary, // Teal for active
        backgroundColor: colors.primary + '10', // Faint teal bg
    },
    actionIcon: {
        fontSize: 24,
        marginBottom: 4,
        color: colors.primary,
    },
    actionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMain,
        textAlign: 'center',
    },
    scheduleContainer: {
        marginBottom: 24,
    },
    scheduleHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    viewAllText: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '600',
    },
    scheduleList: {
        backgroundColor: colors.cardBackground,
        borderRadius: 12,
        padding: 16,
        gap: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    scheduleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    tokenBadge: {
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    tokenText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    patientInfo: {
        flex: 1,
    },
    patientName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textMain,
    },
    patientTime: {
        fontSize: 13,
        color: colors.textMuted,
    },
    statusPill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    statusInRoom: {
        backgroundColor: colors.highlight + '40', // Light Teal/Blue
    },
    statusArrived: {
        backgroundColor: colors.secondary + '40', // Light Gold
    },
    statusWaiting: {
        backgroundColor: colors.inputBackground,
    },
    statusDone: {
        backgroundColor: colors.success + '40',
    },
    statusPillText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMain,
    },
    emptySchedule: {
        paddingVertical: 40,
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    emptyScheduleText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 8,
    },
    emptyScheduleSubtext: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
    },
});

export default DashboardScreen;
