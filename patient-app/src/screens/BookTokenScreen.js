import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView, FlatList, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { getSlots, bookToken, cancelToken, rescheduleToken } from '../api'; // Import API functions
import { useUser } from '../context/UserContext'; // Get user context
import CustomAlert from '../components/CustomAlert'; // Import CustomAlert
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function BookTokenScreen({ navigation, route }) {
    const { userData, refreshUserData } = useUser();
    const { doctor, bookingFor, patientDetails, oldTokenId, oldTokenDate } = route.params || {}; // Get params
    const insets = useSafeAreaInsets();

    const [selectedDate, setSelectedDate] = useState(0); // Index of selected date
    const [selectedSlot, setSelectedSlot] = useState(null); // ID of selected slot (SlotId)
    const [dates, setDates] = useState([]);
    const [agreedToTerms, setAgreedToTerms] = useState(false);

    // API State
    const [slots, setSlots] = useState([]);
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);

    const [isBooking, setIsBooking] = useState(false);

    // Custom Alert State
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        buttons: []
    });
    const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));
    const showAlert = (title, message, buttons = [{ text: "OK", onPress: hideAlert }]) => {
        setAlertConfig({ visible: true, title, message, buttons });
    };

    useEffect(() => {
        // Generate next 7 days
        const nextDays = [];
        const today = new Date();
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);

            // Format for API: YYYY-MM-DD
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            const apiDate = `${yyyy}-${mm}-${dd}`;

            nextDays.push({
                id: i,
                day: days[date.getDay()],
                date: date.getDate(),
                fullDate: date,
                apiDate: apiDate,
            });
        }

        // Apply Rescheduling Restriction
        if (oldTokenId && oldTokenDate) {
            // Filter to only include the date of the original token
            // Note: This assumes the original token date is within the next 7 days or is today.
            // If it's a future date beyond 7 days, it won't appear, which acts as a safeguard or limitation.
            // Requirement: "only that day can reschedule"
            const restrictedDates = nextDays.filter(d => d.apiDate === oldTokenDate);

            if (restrictedDates.length > 0) {
                setDates(restrictedDates);
                setSelectedDate(0); // Auto-select the only available date
            } else {
                // Fallback: If date is not in next 7 days (e.g., rescheduling a token for 2 weeks out?),
                // we might need to construct it manually. Alternatively, we show nothing or alert logic?
                // For now, let's assume valid reschedule range.
                // Filter logic acts as the restriction.
                setDates(restrictedDates);
                if (restrictedDates.length === 0) {
                    showAlert("Notice", "You can only reschedule for the same day. That day is not currently available for booking.");
                }
            }
        } else {
            setDates(nextDays);
        }

    }, [oldTokenId, oldTokenDate]);

    // Fetch slots when date or doctor changes
    useEffect(() => {
        if (dates.length > 0 && doctor) {
            fetchSlots(dates[selectedDate].apiDate);
        }
    }, [selectedDate, dates, doctor]);

    const fetchSlots = async (dateStr) => {
        setIsLoadingSlots(true);
        setSlots([]); // Clear previous slots
        setSelectedSlot(null); // Reset selection
        try {
            // Pass current user ID to check if they already booked a slot
            const responseData = await getSlots(doctor?.doctorId, dateStr, userData?.patientId);

            // Check for holiday
            if (responseData.holiday && responseData.holiday.isHoliday) {
                setSlots([]);
                // You can add a state variable for holiday message if you want to show it explicitly
                // For now, let's just alert or clear slots. Ideally, we should render a "Holiday" view.
                showAlert("Clinic Closed", `Doctor is on holiday: ${responseData.holiday.reason}`);
                setSlots([]); // Ensure slots are empty
                return;
            }

            let fetchedSlots = responseData.slots || []; // Handle cases where slots might be undefined

            // Normalize slots (Backend PascalCase -> Frontend camelCase & Logic)
            fetchedSlots = fetchedSlots.map(slot => {
                // Determine derived props
                const maxTokens = slot.MaxTokens || slot.maxTokens || 0;
                const tokenCount = slot.TokenCount || slot.tokenCount || 0;
                const remaining = maxTokens - tokenCount;
                const isActive = slot.IsActive !== undefined ? slot.IsActive : (slot.isActive !== undefined ? slot.isActive : true);

                let status = 'Available';
                if (remaining <= 0) status = 'Full';
                if (!isActive) status = 'Unavailable'; // or 'Booked'

                // Calculate estimated wait (naive: based on token count * 10 mins or from doctor settings?)
                // Assuming 10 mins per token for now or 0 if unknown, better to fetch from settings if possible, 
                // but for now, let's use a safe default or 0.
                // Actually, HomeScreen uses 'queueStatus.estimatedWaitTime'. 
                // Here we can estimate wait based on TokenCount * 10? 
                // Let's keep it simple or use 0 to avoid errors.
                const estimatedWaitMinutes = tokenCount * 5;

                // Robust time parsing (Handle ISO string or HH:MM:SS)
                const parseTime = (t) => {
                    if (!t) return "00:00";
                    if (typeof t === 'string' && t.includes('T')) {
                        return t.split('T')[1].substring(0, 5); // Extract HH:MM from ISO
                    }
                    if (typeof t === 'string') {
                        return t.substring(0, 5); // Extract HH:MM from HH:MM:SS
                    }
                    return "00:00";
                };

                return {
                    ...slot,
                    slotId: slot.SlotId || slot.slotId,
                    startTime: parseTime(slot.StartTime || slot.startTime),
                    endTime: parseTime(slot.EndTime || slot.endTime),
                    maxTokens: maxTokens,
                    currentCount: tokenCount,
                    remaining: remaining,
                    status: status,
                    estimatedWaitMinutes: estimatedWaitMinutes,
                    startTokenNumber: slot.StartTokenNumber || slot.startTokenNumber || 0
                };
            });

            // Rule: Hide past slots (startTime < current time for today)
            const todayStr = new Date().toISOString().split('T')[0];
            if (dateStr === todayStr) {
                const now = new Date();
                const currentMinutes = now.getHours() * 60 + now.getMinutes();

                fetchedSlots = fetchedSlots.filter(slot => {
                    const timeStr = slot.startTime; // normalized "HH:MM"
                    if (!timeStr) return false;
                    const [h, m] = timeStr.split(':').map(Number);
                    const slotMinutes = h * 60 + m;
                    return slotMinutes > currentMinutes;
                });
            }

            setSlots(fetchedSlots);
        } catch (error) {
            console.error('Error fetching slots:', error);
            Alert.alert('Error', 'Failed to load available slots. Please try again.');
        } finally {
            setIsLoadingSlots(false);
        }
    };

    // Reset agreement when slot changes
    useEffect(() => {
        setAgreedToTerms(false);
    }, [selectedSlot]);

    // Handle "Book Token" Logic
    const handleBook = async () => {
        if (!selectedSlot || !agreedToTerms) return;

        const selectedSlotDetails = getSelectedSlotDetails();
        const selectedDateDetails = dates[selectedDate];
        const dateStr = selectedDateDetails.id === 0 ? 'Today' :
            selectedDateDetails.id === 1 ? 'Tomorrow' :
                `${selectedDateDetails.day}, ${selectedDateDetails.date}`;

        // 1. If "For Someone Else" -> Go to PatientDetails (if not already there)
        // IF bookingFor === 'other', we navigate to PatientDetails passing the slot info
        if (bookingFor === 'other') {
            navigation.navigate('PatientDetails', {
                doctor,
                slot: selectedSlotDetails,
                date: dateStr,
                apiDate: selectedDateDetails.apiDate
            });
            return;
        }

        // 2. If "For Myself" -> Call API immediately
        if (bookingFor === 'self') {
            setIsBooking(true);
            try {
                const payload = {
                    doctorId: doctor?.doctorId,
                    slotId: selectedSlotDetails.slotId, // Ensure API returns 'slotId'
                    patientId: userData?.patientId, // From context
                    forSomeoneElse: false
                };

                let response;
                if (oldTokenId) {
                    // Reschedule Flow
                    const reschedulePayload = {
                        ...payload,
                        oldTokenId,
                        newSlotId: selectedSlotDetails.slotId
                    };
                    response = await rescheduleToken(reschedulePayload);
                } else {
                    // Normal Booking Flow
                    response = await bookToken(payload);
                }

                // Refresh data to get new token and notification
                await refreshUserData(userData.patientId);

                // Handle different response structures (Booking vs Rescheduling)
                const finalTokenNumber = response.tokenNumber || response.TokenNumber || response.newTokenNumber || response.NewTokenNumber;

                // Success! Navigate to Confirmation
                navigation.navigate('TokenConfirmation', {
                    tokenNumber: `Tok-${finalTokenNumber}`,
                    slotTime: selectedSlotDetails.startTime + ' - ' + selectedSlotDetails.endTime,
                    position: finalTokenNumber,
                    waitTime: selectedSlotDetails.estimatedWaitMinutes + ' min',
                    date: dateStr,
                    doctorName: doctor?.fullName || doctor?.FullName, // Pass doctor name
                    clinicName: doctor?.clinicName || doctor?.ClinicName || doctor?.clinic, // Pass clinic name
                    clinicAddress: doctor?.clinicAddress || doctor?.ClinicAddress || doctor?.address || doctor?.Address // Pass clinic address with fallbacks
                });

            } catch (error) {
                console.error('Booking error:', error);
                Alert.alert('Booking Failed', error.message || 'Something went wrong.');
            } finally {
                setIsBooking(false);
            }
        }
    };

    // Get selected slot details
    const getSelectedSlotDetails = () => {
        return slots.find(slot => slot.slotId === selectedSlot);
    };

    const formatTime = (time) => {
        // Basic formatter if time is "09:00:00" -> "9:00 AM"
        // This depends on backend format. Assuming HH:mm:ss
        if (!time) return '';
        const [hours, minutes] = time.split(':');
        const h = parseInt(hours, 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${minutes} ${ampm}`;
    };

    const renderDateItem = ({ item, index }) => (
        <TouchableOpacity
            style={[styles.dateCard, selectedDate === index && styles.selectedDateCard]}
            onPress={() => setSelectedDate(index)}
        >
            <Text style={[styles.dayText, selectedDate === index && styles.selectedText]}>{item.day}</Text>
            <Text style={[styles.dateText, selectedDate === index && styles.selectedText]}>{item.date}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Book Appointment - {doctor?.fullName || 'Doctor'}</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Date Selection */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                        <Text style={styles.sectionTitle}>Select Date</Text>
                    </View>
                    <FlatList
                        data={dates}
                        renderItem={renderDateItem}
                        keyExtractor={(item) => item.id.toString()}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.datesContainer}
                    />
                </View>

                {/* Time Slot Selection */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="time-outline" size={20} color={colors.primary} />
                        <Text style={styles.sectionTitle}>Select Time Slot</Text>
                    </View>

                    {isLoadingSlots ? (
                        <View style={{ padding: 20 }}>
                            <ActivityIndicator size="small" color={colors.primary} />
                            <Text style={{ textAlign: 'center', color: colors.textMuted, marginTop: 10 }}>Loading slots...</Text>
                        </View>
                    ) : slots.length === 0 ? (
                        <Text style={{ padding: 20, textAlign: 'center', color: colors.textMuted }}>No slots available for this date.</Text>
                    ) : (
                        <View style={styles.slotsContainer}>
                            {slots.map((slot) => (
                                <TouchableOpacity
                                    key={slot.slotId}
                                    style={[
                                        styles.slotCard,
                                        selectedSlot === slot.slotId && styles.selectedSlotCard,
                                        (slot.status === 'Full' || slot.remaining === 0 || slot.status === 'Booked') && styles.disabledSlotCard
                                    ]}
                                    onPress={() => slot.status === 'Available' && slot.remaining > 0 && setSelectedSlot(slot.slotId)}
                                    disabled={slot.status !== 'Available' || slot.remaining === 0}
                                >
                                    <View style={styles.slotHeader}>
                                        <Text style={[
                                            styles.slotTime,
                                            (slot.status === 'Full' || slot.remaining === 0 || slot.status === 'Booked') && styles.disabledText
                                        ]}>{formatTime(slot.startTime)} - {formatTime(slot.endTime)}</Text>
                                        {(slot.status === 'Full' || slot.remaining === 0) && (
                                            <Text style={styles.fullBookedText}>Fully Booked</Text>
                                        )}
                                        {slot.status === 'Unavailable' && (
                                            <Text style={styles.bookedText}>Unavailable</Text>
                                        )}
                                    </View>

                                    {slot.status === 'Available' && (
                                        <View style={styles.slotDetails}>
                                            <View style={styles.detailItem}>
                                                <Ionicons name="people-outline" size={14} color={colors.textMuted} />
                                                <Text style={styles.detailText}>Apt #{slot.startTokenNumber + slot.currentCount}</Text>
                                            </View>
                                            <View style={styles.detailItem}>
                                                <Text style={[styles.detailText, { color: colors.success }]}>
                                                    Wait: ~{slot.estimatedWaitMinutes} min
                                                </Text>
                                            </View>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Booking Summary - Only show when slot is selected */}
                {selectedSlot && (
                    <View style={styles.section}>
                        <View style={styles.summaryHeader}>
                            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                            <Text style={styles.sectionTitle}>Booking Summary</Text>
                        </View>
                        <View style={styles.summaryContent}>
                            <Text style={styles.summaryTime}>
                                {formatTime(getSelectedSlotDetails()?.startTime)} - {formatTime(getSelectedSlotDetails()?.endTime)}
                            </Text>
                            <Text style={styles.summaryDetail}>Appointment #{getSelectedSlotDetails()?.startTokenNumber + getSelectedSlotDetails()?.currentCount}</Text>
                            <Text style={styles.summaryEstimate}>
                                Estimated wait time: ~{getSelectedSlotDetails()?.estimatedWaitMinutes} min
                            </Text>
                        </View>
                    </View>
                )}

                {/* Agreement Checkbox moved to footer */}

                {/* Bottom Spacer */}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Bottom Action Button */}
            <View style={styles.footer}>
                {/* Agreement Checkbox - Fixed in footer */}
                {selectedSlot && (
                    <View style={[styles.agreementContainer, { marginHorizontal: 0, marginBottom: 16 }]}>
                        <TouchableOpacity
                            style={styles.checkboxContainer}
                            onPress={() => setAgreedToTerms(!agreedToTerms)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
                                {agreedToTerms && (
                                    <Ionicons name="checkmark" size={16} color="white" />
                                )}
                            </View>
                            <Text style={styles.agreementText}>
                                I understand that the wait time is approximate. I will arrive 10 minutes early.
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.actionButton, (!selectedSlot || !agreedToTerms || isBooking) && styles.disabledButton]}
                    onPress={handleBook}
                    disabled={!selectedSlot || !agreedToTerms || isBooking}
                >
                    {isBooking ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.actionButtonText}>
                            {!selectedSlot
                                ? 'Select a time slot'
                                : !agreedToTerms
                                    ? 'Please accept terms to continue'
                                    : 'Book Appointment'}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
            {/* Custom Alert Component */}
            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                buttons={alertConfig.buttons}
                onClose={hideAlert}
            />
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
        paddingBottom: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
    },
    content: {
        flex: 1,
        padding: 20,
    },
    section: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginLeft: 8,
    },
    datesContainer: {
        paddingRight: 20,
    },
    dateCard: {
        width: 60,
        height: 70,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        backgroundColor: colors.cardBackground,
    },
    selectedDateCard: {
        borderColor: colors.secondary, // Gold border
        backgroundColor: colors.secondary + '20', // Light Gold bg
    },
    dayText: {
        fontSize: 12,
        color: colors.textMuted,
        marginBottom: 4,
    },
    dateText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
    },
    selectedText: {
        color: colors.textMain, // Keep text dark for contrast on light gold, or use primary?
    },
    slotsContainer: {
        gap: 12,
    },
    slotCard: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 16,
        backgroundColor: colors.cardBackground,
    },
    selectedSlotCard: {
        borderColor: colors.secondary,
        backgroundColor: colors.secondary + '20',
    },
    disabledSlotCard: {
        backgroundColor: colors.inputBackground,
        borderColor: colors.border,
        opacity: 0.7,
    },
    slotHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    slotTime: {
        fontSize: 16,
        color: colors.textMain,
        fontWeight: '500',
    },
    disabledText: {
        color: colors.textMuted,
    },
    fullBookedText: {
        fontSize: 12,
        color: colors.error,
        backgroundColor: colors.error + '10',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    bookedText: {
        fontSize: 12,
        color: colors.primary,
        backgroundColor: colors.primary + '10',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    slotDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    detailText: {
        fontSize: 13,
        color: colors.textBody,
    },
    footer: {
        padding: 20,
        backgroundColor: colors.cardBackground,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    actionButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    disabledButton: {
        backgroundColor: colors.inputBackground,
        opacity: 0.5,
        shadowOpacity: 0,
    },
    actionButtonText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: 'bold',
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    summaryContent: {
        backgroundColor: colors.secondary + '20', // Light Gold
        padding: 12,
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: colors.secondary,
    },
    summaryTime: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 4,
    },
    summaryDetail: {
        fontSize: 14,
        color: colors.textBody,
        marginBottom: 2,
    },
    summaryEstimate: {
        fontSize: 14,
        color: colors.primary, // Teal for emphasis
        fontWeight: '500',
    },
    agreementContainer: {
        backgroundColor: colors.cardBackground,
        borderRadius: 12,
        padding: 16,
        marginHorizontal: 20,
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: colors.textMuted,
        marginRight: 12,
        marginTop: 2,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.inputBackground,
    },
    checkboxChecked: {
        backgroundColor: colors.secondary, // Gold check
        borderColor: colors.secondary,
    },
    agreementText: {
        flex: 1,
        fontSize: 13,
        color: colors.textBody,
        lineHeight: 20,
    },
});
