import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, RefreshControl, Modal } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import ScreenWrapper from '../components/ScreenWrapper';
import BottomNav from '../components/BottomNav';
import AppHeader from '../components/AppHeader';
import SwipeNavigator from '../components/SwipeNavigator';
import { useAlerts } from '../contexts/AlertsContext';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { useClinic } from '../contexts/ClinicContext';
import { getDoctorQueue, updateTokenStatus } from '../api';
import { usePopup } from '../contexts/PopupContext';
import { colors } from '../utils/colors';

const QueueScreen = ({ navigation, route }) => {
    const isFocused = useIsFocused();
    const { doctor } = useDoctorAuth();
    const { clinicStatus } = useClinic();
    const { addNotification } = useAlerts();
    const { showPopup } = usePopup();

    // Params from Dashboard
    const { date: paramDate, filter: paramFilter } = route.params || {};

    const [activeFilter, setActiveFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [queueData, setQueueData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const previousTokenIds = useRef(new Set());
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Effect to handle passed params
    useEffect(() => {
        if (paramDate) {
            setSelectedDate(paramDate);
        }
        if (paramFilter) {
            setActiveFilter(paramFilter);
        }
    }, [paramDate, paramFilter]);

    // Keep selectedPatient in sync with queueData updates
    useEffect(() => {
        if (selectedPatient && queueData.length > 0) {
            const updated = queueData.find(p => p.TokenId === selectedPatient.TokenId);
            if (updated) {
                setSelectedPatient(updated);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queueData]);

    const openPatientDetails = (patient) => {
        setSelectedPatient(patient);
        setModalVisible(true);
    };

    const fetchQueue = useCallback(async (isRefresh = false) => {
        if (!doctor?.doctorId) return;

        try {
            if (isRefresh) setRefreshing(true);

            // Use selectedDate instead of always 'today'
            const targetDate = selectedDate || new Date().toISOString().split('T')[0];
            const data = await getDoctorQueue(doctor.doctorId, targetDate);

            // Check for new booking
            // Check for new bookings by comparing Token IDs
            const currentIds = new Set(data.map(d => d.TokenId));

            if (previousTokenIds.current.size > 0) {
                const newBookings = data.filter(d => !previousTokenIds.current.has(d.TokenId));

                newBookings.forEach(newBooking => {
                    addNotification({
                        type: 'info',
                        title: `New booking: ${newBooking.DisplayName || 'Patient'}`,
                        message: `Apt #${newBooking.TokenNumber} - ${newBooking.DisplayPhone || ''}`,
                        icon: 'bell',
                        color: '#3B82F6',
                    });
                });
            }

            // Update ref for next time
            previousTokenIds.current = currentIds;
            setQueueData(data);
        } catch (error) {
            console.error("Queue fetch error", error);
        } finally {
            if (isRefresh) setRefreshing(false);
        }
    }, [doctor, selectedDate]);

    // Initial load & Polling
    useEffect(() => {
        if (isFocused) {
            fetchQueue();
            const interval = setInterval(() => fetchQueue(), 10000); // Poll every 10s
            return () => clearInterval(interval);
        }
    }, [isFocused, fetchQueue]);

    const onRefresh = () => {
        fetchQueue(true);
    };

    // Calculate counts from fresh data
    const allCount = queueData.length;
    const waitingCount = queueData.filter(p => p.Status === 'Booked' || p.Status === 'InRoom').length;
    const pendingCount = queueData.filter(p => p.Status === 'Pending').length;
    const completedCount = queueData.filter(p => p.Status === 'Completed').length;
    const cancelledCount = queueData.filter(p => p.Status === 'Cancelled').length;

    const filters = [
        { name: 'All', count: allCount },
        { name: 'Waiting', count: waitingCount },
        { name: 'Pending', count: pendingCount },
        { name: 'Completed', count: completedCount },
        { name: 'Cancelled', count: cancelledCount },
    ];

    const filteredPatients = activeFilter === 'All'
        ? queueData
        : queueData.filter(p => {
            if (activeFilter === 'Waiting') return p.Status === 'Booked' || p.Status === 'InRoom';
            if (activeFilter === 'Pending') return p.Status === 'Pending';
            if (activeFilter === 'Completed') return p.Status === 'Completed';
            if (activeFilter === 'Cancelled') return p.Status === 'Cancelled';
            return true;
        });

    const handleAction = async (action, item) => {
        if (isProcessing) return; // Prevent double taps

        // STRICT BLOCKING: Check Clinic Status
        if (clinicStatus === 'paused') {
            showPopup(
                "Clinic is Paused",
                "Clinic is currently paused. Patient servicing is temporarily stopped.",
                [{ text: "OK" }]
            );
            return;
        }

        if (clinicStatus === 'closed') {
            showPopup(
                "Clinic is Closed",
                "Clinic has been closed. No further patient actions are allowed.",
                [{ text: "OK" }]
            );
            return;
        }

        let updates = [];

        // Helper to find next patient based on filter
        const getNextPatient = () => {
            if (activeFilter === 'Pending') {
                return queueData.find(p => p.Status === 'Pending');
            }
            return queueData.find(p => p.Status === 'Booked');
        };

        // Helper to check if time has passed
        const checkIfTimePassed = (timeStr) => {
            if (!timeStr) return false;

            const now = new Date();
            const currentHours = now.getHours();
            const currentMinutes = now.getMinutes();

            let targetHours = 0;
            let targetMinutes = 0;

            if (timeStr.includes('T')) {
                // ISO String
                const date = new Date(timeStr);
                targetHours = date.getHours();
                targetMinutes = date.getMinutes();
            } else if (timeStr.includes(':')) {
                // "HH:mm:ss"
                const parts = timeStr.split(':');
                targetHours = parseInt(parts[0], 10);
                targetMinutes = parseInt(parts[1], 10);
            } else {
                return false;
            }

            if (currentHours > targetHours) return true;
            if (currentHours === targetHours && currentMinutes >= targetMinutes) return true;
            return false;
        };

        // Shared Logic: Confirm Completion & Check Next Pending
        const confirmAndComplete = (patientToComplete) => {
            showPopup(
                "Complete Patient Checkup?",
                "Are you sure the patient consultation is completed?",
                [
                    { text: "NO", style: "cancel" },
                    {
                        text: "YES, COMPLETE",
                        style: "destructive", // Gold (User Request)
                        onPress: async () => {
                            setIsProcessing(true);
                            let confirmUpdates = [];

                            // 1. Complete the target patient
                            confirmUpdates.push({ ...patientToComplete, Status: 'Completed' });

                            // 2. Check next patient logic
                            // If we are completing the current InRoom patient, check the NEXT booking
                            const currentInRoom = queueData.find(p => p.Status === 'InRoom');
                            const isServingTarget = currentInRoom && currentInRoom.TokenId === patientToComplete.TokenId;

                            if (isServingTarget) {
                                const next = getNextPatient();
                                if (next && next.Status === 'Booked') { // Only check if currently Waiting (Booked)
                                    const timePassed = checkIfTimePassed(next.StartTime);
                                    if (timePassed) {
                                        confirmUpdates.push({ ...next, Status: 'Pending' });
                                    }
                                    // If time hasn't passed, do nothing (stays Booked)
                                }
                            }

                            await processUpdates(confirmUpdates);
                            setIsProcessing(false);
                        }
                    }
                ]
            );
        };

        if (action === 'Next Patient') {
            const currentInRoom = queueData.find(p => p.Status === 'InRoom');
            const nextPatient = getNextPatient();

            if (!nextPatient && !currentInRoom) {
                const message = activeFilter === 'Pending' ? "No pending patients." : "No waiting patients.";
                showPopup("Queue Empty", message);
                return;
            }

            if (currentInRoom) {
                // Someone is serving -> Confirmation flow
                confirmAndComplete(currentInRoom);
            } else {
                // No one serving -> Immediate serve
                if (nextPatient) {
                    updates.push({ ...nextPatient, Status: 'InRoom' });
                }
            }
        }
        else if (action === 'Mark Done') {
            // "Pass" button action
            confirmAndComplete(item);
            return; // confirmAndComplete handles updates
        }
        else if (action === 'Serve Pending') {
            // Logic to move a Pending patient to InRoom
            const currentInRoom = queueData.find(p => p.Status === 'InRoom');
            if (currentInRoom) {
                updates.push({ ...currentInRoom, Status: 'Completed' });
            }
            updates.push({ ...item, Status: 'InRoom' });
        }
        else if (action === 'Mark Pending') {
            showPopup(
                "Mark as Pending?",
                "Are you sure you want to move this appointment to Pending?",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Yes, Mark Pending",
                        onPress: async () => {
                            setIsProcessing(true);
                            await processUpdates([{ ...item, Status: 'Pending' }]);
                            setIsProcessing(false);
                        }
                    }
                ]
            );
            return;
        }
        else if (action === 'Cancel') {
            showPopup(
                "Cancel Appointment?",
                "Are you sure you want to CANCEL this appointment? This cannot be undone.",
                [
                    { text: "No", style: "cancel" },
                    {
                        text: "Yes, Cancel Appointment",
                        // style: "destructive", // If supported by custom popup, else generic
                        onPress: async () => {
                            setIsProcessing(true);
                            await processUpdates([{ ...item, Status: 'Cancelled' }]);
                            setIsProcessing(false);
                        }
                    }
                ]
            );
            return;
        }

        if (updates.length > 0) {
            setIsProcessing(true);
            await processUpdates(updates);
            setIsProcessing(false);
        }
    };

    const processUpdates = async (updates) => {
        // Optimistic Update
        const updatedQueue = queueData.map(p => {
            const update = updates.find(u => u.TokenId === p.TokenId);
            return update ? update : p;
        });
        setQueueData(updatedQueue);

        // API Calls
        try {
            for (const update of updates) {
                await updateTokenStatus(update.TokenId || update.TokenNumber, update.Status);
            }
        } catch (error) {
            console.error("Failed to update status", error);
            showPopup("Error", "Failed to update status.");
            fetchQueue(); // Revert on failure
        }
    };

    // Helper to format time safely
    const formatTime = (timeStr) => {
        if (!timeStr) return '--:--';
        // If it comes as full date 1970..., try to extract time
        if (timeStr.includes('T')) {
            return timeStr.split('T')[1].slice(0, 5);
        }
        // If it matches HH:mm:ss
        if (timeStr.includes(':')) {
            return timeStr.slice(0, 5);
        }
        return timeStr;
    };

    return (
        <ScreenWrapper>
            <SwipeNavigator currentScreen="Queue" navigation={navigation}>
                <View style={{ flex: 1 }}>
                    <AppHeader />

                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                        }
                    >
                        <View style={styles.mainContent}>
                            <View style={styles.pageHeader}>
                                <View>
                                    <Text style={styles.pageTitle}>Appointment Queue</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                        <Text style={styles.pageSubtitle}>{waitingCount} patients waiting</Text>
                                        <Text style={[styles.pageSubtitle, { color: colors.secondary }]}>• {selectedDate}</Text>
                                    </View>
                                </View>
                                <TouchableOpacity style={styles.nextPatientButton} onPress={() => handleAction('Next Patient')}>
                                    <Text style={styles.nextPatientText}>Next Patient</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Filters */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={true}
                                nestedScrollEnabled={true}
                                style={styles.filtersContainer}
                                contentContainerStyle={styles.filtersContentContainer}
                            >
                                {filters.map((filter) => (
                                    <TouchableOpacity
                                        key={filter.name}
                                        style={[
                                            styles.filterTab,
                                            activeFilter === filter.name && styles.filterTabActive
                                        ]}
                                        onPress={() => setActiveFilter(filter.name)}
                                    >
                                        <Text style={[
                                            styles.filterText,
                                            activeFilter === filter.name && styles.filterTextActive
                                        ]}>
                                            {filter.name} ({filter.count})
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            {/* Patient List */}
                            <View style={styles.patientList}>
                                {filteredPatients.length === 0 ? (
                                    <View style={{ padding: 20, alignItems: 'center' }}>
                                        <Text style={{ color: '#718096' }}>No bookings found.</Text>
                                    </View>
                                ) : (
                                    // Group by Slot Time
                                    Object.entries(filteredPatients.reduce((groups, patient) => {
                                        const timeKey = formatTime(patient.StartTime);
                                        if (!groups[timeKey]) groups[timeKey] = [];
                                        groups[timeKey].push(patient);
                                        return groups;
                                    }, {})).sort().map(([time, patients]) => (
                                        <View key={time} style={{ marginBottom: 20 }}>
                                            {/* Slot Header */}
                                            <View style={{ backgroundColor: '#E2E8F0', padding: 8, borderRadius: 8, marginBottom: 10 }}>
                                                <Text style={{ fontWeight: 'bold', color: '#4A5568' }}>⏰ Slot: {time}</Text>
                                            </View>

                                            {/* Patients in this slot */}
                                            {patients.map((patient) => (
                                                <View key={patient.TokenId || patient.TokenNumber} style={[
                                                    styles.patientCard,
                                                    patient.Status === 'InRoom' && { borderColor: colors.primary, borderWidth: 2 },
                                                    { marginBottom: 10 }
                                                ]}>
                                                    <View style={[styles.cardHeader,
                                                    patient.Status === 'InRoom' && { borderLeftColor: colors.primary, borderLeftWidth: 3, paddingLeft: 12 }
                                                    ]}>
                                                        <View style={[styles.tokenBadge,
                                                        { backgroundColor: patient.Status === 'InRoom' ? colors.primary + '20' : colors.cardBackground }
                                                        ]}>
                                                            <Text style={[styles.tokenText, { color: patient.Status === 'InRoom' ? colors.primary : colors.textMain }]}>#{patient.TokenNumber}</Text>
                                                        </View>
                                                        <TouchableOpacity style={styles.patientMainInfo} onPress={() => openPatientDetails(patient)}>
                                                            <Text style={styles.patientName}>{patient.DisplayName || `Guest ${patient.PatientId ? '(' + patient.PatientId + ')' : ''}`}</Text>
                                                            <Text style={styles.patientDetails}>
                                                                {patient.DisplayPhone || 'No Phone'}
                                                            </Text>
                                                        </TouchableOpacity>
                                                        {/* Status Badge */}
                                                        <View style={[
                                                            styles.statusBadge,
                                                            {
                                                                backgroundColor:
                                                                    patient.Status === 'Booked' ? colors.inputBackground :
                                                                        patient.Status === 'InRoom' ? colors.highlight + '40' :
                                                                            patient.Status === 'Pending' ? colors.secondary + '40' : // Light gold for pending
                                                                                patient.Status === 'Completed' ? colors.success + '40' : colors.error + '20' // Light red for cancelled
                                                            }
                                                        ]}>
                                                            <Text style={[styles.statusBadgeText, { color: '#2D3748' }]}>
                                                                {patient.Status === 'Booked' ? 'Waiting' :
                                                                    patient.Status === 'InRoom' ? 'Serving' :
                                                                        patient.Status === 'Pending' ? 'Pending' :
                                                                            patient.Status}
                                                            </Text>
                                                        </View>
                                                    </View>

                                                    <View style={styles.cardFooter}>
                                                        <View style={styles.timeInfo}>
                                                            <Text style={styles.timeText}>🕒 {formatTime(patient.StartTime)}</Text>
                                                        </View>

                                                        <View style={styles.actionButtons}>
                                                            {patient.Status !== 'Completed' && patient.Status !== 'Cancelled' && (
                                                                <>
                                                                    <TouchableOpacity
                                                                        style={[styles.iconButton, styles.iconButtonBlue]}
                                                                        onPress={() => handleAction('Mark Done', patient)}
                                                                    >
                                                                        <Feather name="check" size={18} color="#3B82F6" />
                                                                    </TouchableOpacity>
                                                                    <TouchableOpacity
                                                                        style={[styles.iconButton, { backgroundColor: '#FEF3C7', marginRight: 8 }]}
                                                                        onPress={() => handleAction('Mark Pending', patient)}
                                                                    >
                                                                        <Feather name="clock" size={18} color="#D97706" />
                                                                    </TouchableOpacity>
                                                                    <TouchableOpacity
                                                                        style={[styles.iconButton, styles.iconButtonRed]}
                                                                        onPress={() => handleAction('Cancel', patient)}
                                                                    >
                                                                        <Feather name="x" size={18} color="#EF4444" />
                                                                    </TouchableOpacity>
                                                                </>
                                                            )}
                                                        </View>
                                                    </View>
                                                </View>
                                            ))}
                                        </View>
                                    ))
                                )}
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </SwipeNavigator>

            <BottomNav activeTab="Queue" navigation={navigation} />

            {/* Patient Details Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Patient Details</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Feather name="x" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        {selectedPatient && (
                            <ScrollView contentContainerStyle={styles.modalBody}>
                                <View style={styles.modalProfileImageContainer}>
                                    {selectedPatient.ClientProfileImage ? (
                                        <Image
                                            source={{ uri: selectedPatient.ClientProfileImage }}
                                            style={styles.modalProfileImage}
                                        />
                                    ) : (
                                        <View style={styles.modalProfilePlaceholder}>
                                            <Text style={styles.modalProfilePlaceholderText}>
                                                {selectedPatient.DisplayName ? selectedPatient.DisplayName.charAt(0).toUpperCase() : '?'}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Feather name="user" size={20} color={colors.primary} />
                                    </View>
                                    <View>
                                        <Text style={styles.detailLabel}>Name</Text>
                                        <Text style={styles.detailValue}>{selectedPatient.DisplayName || 'N/A'}</Text>
                                    </View>
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Feather name="phone" size={20} color={colors.primary} />
                                    </View>
                                    <View>
                                        <Text style={styles.detailLabel}>Phone</Text>
                                        <Text style={styles.detailValue}>{selectedPatient.DisplayPhone || 'N/A'}</Text>
                                    </View>
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Feather name="calendar" size={20} color={colors.primary} />
                                    </View>
                                    <View>
                                        <Text style={styles.detailLabel}>Age</Text>
                                        <Text style={styles.detailValue}>{selectedPatient.DisplayAge ? `${selectedPatient.DisplayAge} Years` : 'N/A'}</Text>
                                    </View>
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Feather name="users" size={20} color={colors.primary} />
                                    </View>
                                    <View>
                                        <Text style={styles.detailLabel}>Gender</Text>
                                        <Text style={styles.detailValue}>{selectedPatient.DisplayGender || 'N/A'}</Text>
                                    </View>
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={styles.detailIconContainer}>
                                        <Feather name="mail" size={20} color={colors.primary} />
                                    </View>
                                    <View>
                                        <Text style={styles.detailLabel}>Email</Text>
                                        <Text style={styles.detailValue}>{selectedPatient.DisplayEmail || 'N/A'}</Text>
                                    </View>
                                </View>
                            </ScrollView>
                        )}
                        <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                            <Text style={styles.closeButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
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
        backgroundColor: colors.lightPrimary, // Light Teal (User Request)
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white, // Box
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
    statusBadgeOpen: {
        backgroundColor: colors.success + '20',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.success,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMain,
    },
    profileIcon: {
        width: 36,
        height: 36,
        backgroundColor: colors.primary,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.secondary,
    },
    profileIconText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textWhite,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 80,
        backgroundColor: colors.lightPrimary, // Light Teal (Match Header)
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    pageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
    },
    pageSubtitle: {
        fontSize: 14,
        color: colors.textBody,
    },
    nextPatientButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    nextPatientText: {
        color: colors.buttonText, // Dark Teal
        fontWeight: '700',
        fontSize: 14,
    },
    filtersContainer: {
        marginBottom: 20,
        height: 60,
    },
    filtersContentContainer: {
        flexDirection: 'row',
        paddingRight: 20,
        alignItems: 'center',
    },
    filterTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: colors.inputBackground,
        marginRight: 10,
        borderWidth: 1,
        borderColor: colors.border,
    },
    filterTabActive: {
        backgroundColor: colors.secondary + '30', // Light Gold
        borderColor: colors.secondary,
    },
    filterText: {
        fontSize: 14,
        color: colors.textMuted,
        fontWeight: '500',
    },
    filterTextActive: {
        color: colors.buttonText, // Dark Teal
        fontWeight: '700',
    },
    patientList: {
        gap: 16,
    },
    patientCard: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 16,
        gap: 12,
    },
    tokenBadge: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    tokenText: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: 14,
    },
    patientMainInfo: {
        flex: 1,
    },
    patientName: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 2,
    },
    patientDetails: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 2,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    statusBadgeText: {
        fontSize: 12,
        fontWeight: '600',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: colors.inputBorder,
        paddingTop: 12,
    },
    timeInfo: {
        flex: 1,
    },
    timeText: {
        fontSize: 13,
        color: colors.textBody,
    },
    actionButtons: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.inputBackground,
        marginLeft: 8,
    },
    iconButtonBlue: {
        backgroundColor: colors.primary + '20', // Light Teal
    },
    iconButtonRed: {
        backgroundColor: colors.error + '20',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)', // Dimmed bg
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.cardBackground,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingBottom: 15,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.textMain,
    },
    modalBody: {
        paddingBottom: 20,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: colors.inputBackground, // Light bg for rows
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    detailIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.background, // Cream circle
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        borderWidth: 1,
        borderColor: colors.border,
    },
    detailLabel: {
        fontSize: 12,
        color: colors.textMuted,
        marginBottom: 2,
    },
    detailValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
    },
    modalProfileImageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    modalProfileImage: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.inputBackground,
        borderWidth: 2,
        borderColor: colors.border,
    },
    modalProfilePlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: colors.secondary, // Gold border
    },
    modalProfilePlaceholderText: {
        fontSize: 40,
        fontWeight: 'bold',
        color: colors.textWhite,
    },
    closeButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    closeButtonText: {
        color: colors.buttonText, // Dark Teal
        fontWeight: '700',
        fontSize: 16,
    },
});

export default QueueScreen;
