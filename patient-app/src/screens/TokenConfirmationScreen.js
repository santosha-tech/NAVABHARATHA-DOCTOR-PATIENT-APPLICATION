import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView, Share, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
// import * as Notifications from 'expo-notifications';

// Safely import calendar - will be null if not available
let Calendar = null;
try {
    Calendar = require('expo-calendar');
} catch (error) {

}

// Configure Notification Handler
// Notifications.setNotificationHandler({
//     handleNotification: async () => ({
//         shouldShowAlert: true,
//         shouldPlaySound: true,
//         shouldSetBadge: false,
//     }),
// });

export default function TokenConfirmationScreen({ navigation, route }) {
    // Get booking details from navigation params
    const {
        tokenNumber,
        slotTime,
        position,
        waitTime,
        date,
        doctorName,
        clinicName,
        clinicAddress
    } = route.params || {
        tokenNumber: 'A-34',
        slotTime: '10:00 AM - 11:00 AM',
        position: 2,
        waitTime: '15-20 minutes',
        date: 'Today',
        doctorName: 'Dr. Kumar',
        clinicName: 'Kumar Medical Clinic',
        clinicAddress: 'Shop 12, MG Road, Bangalore - 560001'
    };

    useEffect(() => {
        // Trigger notification when screen mounts
        triggerBookingNotification();
    }, []);

    const triggerBookingNotification = async () => {
        if (Platform.OS === 'web') {

            return;
        }
        // try {
        //     await Notifications.scheduleNotificationAsync({
        //         content: {
        //             title: "Booking Confirmed! ✅",
        //             body: `Your token ${tokenNumber} with ${doctorName} is confirmed for ${date}.`,
        //             data: { tokenNumber, doctorName },
        //         },
        //         trigger: null, // Send immediately
        //     });
        // } catch (error) {
        //     console.log("Notification error:", error);
        // }
    };

    const formatSlotTime = (timeStr) => {
        if (!timeStr) return '';
        // Handle "1970-01-01T09:00:00.000Z - ..." case
        const cleanTime = (t) => {
            if (t.includes('T')) return t.split('T')[1].slice(0, 5);
            if (t.includes(':') && t.length > 5 && !t.includes(' ')) return t.slice(0, 5); // 09:00:00
            return t;
        };

        const parts = timeStr.split(' - ');
        if (parts.length === 2) {
            return `${cleanTime(parts[0])} - ${cleanTime(parts[1])}`;
        }
        return cleanTime(timeStr);
    };

    const displayTime = formatSlotTime(slotTime);

    const handleShare = async () => {
        try {
            await Share.share({
                message: `My Appointment: ${tokenNumber}\nDoctor: ${doctorName}\nTime: ${date}, ${displayTime}\n${clinicName || 'Clinic'}\n${clinicAddress || ''}`,
            });
        } catch (error) {

        }
    };

    const handleAddToCalendar = async () => {
        try {
            // Check if calendar module is available
            if (!Calendar) {
                Alert.alert(
                    'Calendar Not Available',
                    'Calendar functionality is not available. Please make sure the app has been properly built with expo-calendar.',
                    [{ text: 'OK' }]
                );
                return;
            }

            // Request calendar permissions
            const { status } = await Calendar.requestCalendarPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert(
                    'Permission Required',
                    'Please grant calendar permissions to add this appointment to your calendar.',
                    [{ text: 'OK' }]
                );
                return;
            }

            // Get default calendar
            const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
            let defaultCalendar = calendars.find(cal => cal.isPrimary) || calendars[0];

            if (!defaultCalendar) {
                Alert.alert('Error', 'No calendar found on your device');
                return;
            }

            // Parse date and time logic (Simplified for now, as strict parsing depends on improved date formats)
            const startDate = new Date();
            const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // Mock 1 hour

            // Create calendar event
            const eventDetails = {
                title: `Medical Appointment - Apt #${tokenNumber}`,
                startDate: startDate,
                endDate: endDate,
                location: `${clinicName}, ${clinicAddress}`,
                notes: `Doctor: ${doctorName}\nAppointment: ${tokenNumber}\nWait Time: ${waitTime}`,
                alarms: [{ relativeOffset: -60 }],
            };

            const eventId = await Calendar.createEventAsync(defaultCalendar.id, eventDetails);

            if (eventId) {
                Alert.alert(
                    'Success',
                    'Appointment added to your calendar successfully!',
                    [{ text: 'OK' }]
                );
            }
        } catch (error) {
            console.error('Calendar error:', error);
            Alert.alert(
                'Error',
                'Failed to add event to calendar. Please try again.',
                [{ text: 'OK' }]
            );
        }
    };

    const handleGoHome = () => {
        // Navigate to MyTokens tab
        navigation.navigate('Main', {
            screen: 'MyTokens',
            params: {
                newToken: {
                    id: Date.now().toString(),
                    tokenNumber: tokenNumber,
                    status: 'Active',
                    doctorName: doctorName,
                    date: date,
                    time: displayTime,
                    clinic: clinicName || 'Clinic',
                    currentToken: 'A-28', // Mock default
                    position: position,
                    progress: 0.1
                }
            }
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Success Header */}
                <View style={styles.successHeader}>
                    <View style={styles.checkmarkCircle}>
                        <Ionicons name="checkmark" size={48} color="white" />
                    </View>
                    <Text style={styles.successTitle}>Appointment Booked Successfully!</Text>
                    <Text style={styles.successSubtitle}>Your appointment has been confirmed</Text>
                </View>

                {/* Token Card */}
                <View style={styles.tokenCard}>
                    <Text style={styles.tokenLabel}>Your Appointment Number</Text>
                    <Text style={styles.tokenNumber}>{tokenNumber}</Text>

                    {/* QR Code Placeholder */}
                    <View style={styles.qrCodeContainer}>
                        <View style={styles.qrCodePlaceholder}>
                            <Ionicons name="qr-code-outline" size={80} color="#CCC" />
                        </View>
                        <Text style={styles.qrCodeText}>Show this QR code at the clinic reception</Text>
                    </View>
                </View>

                {/* Appointment Details */}
                <View style={styles.detailsCard}>
                    <Text style={styles.detailsTitle}>Appointment Details</Text>

                    <View style={styles.detailRow}>
                        <Ionicons name="calendar" size={20} color={colors.primary} />
                        <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Date & Time</Text>
                            <Text style={styles.detailValue}>{date}, {displayTime}</Text>
                        </View>
                    </View>



                    <View style={styles.detailRow}>
                        <Ionicons name="location" size={20} color={colors.primary} />
                        <View style={styles.detailContent}>
                            <Text style={styles.detailLabel}>Location</Text>
                            <Text style={styles.detailValue}>{clinicName || 'Unknown Clinic'}</Text>
                            <Text style={styles.detailAddress}>{clinicAddress || 'Address not available'}</Text>
                        </View>
                    </View>
                </View>

                {/* Important Instructions */}
                <View style={styles.instructionsCard}>
                    <View style={styles.instructionsHeader}>
                        <Ionicons name="information-circle" size={20} color={colors.primary} />
                        <Text style={styles.instructionsTitle}>Important Instructions</Text>
                    </View>
                    <View style={styles.instructionsList}>
                        <Text style={styles.instructionItem}>• Please arrive 10 minutes before your scheduled time</Text>
                        <Text style={styles.instructionItem}>• Carry your ID proof and previous medical records</Text>
                        <Text style={styles.instructionItem}>• Wear a mask and follow social distancing norms</Text>
                        <Text style={styles.instructionItem}>• Show the QR code at reception for check-in</Text>
                    </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                    <View style={styles.buttonRow}>
                        <TouchableOpacity style={styles.secondaryButton} onPress={handleShare}>
                            <Ionicons name="share-social-outline" size={20} color={colors.primary} />
                            <Text style={styles.secondaryButtonText}>Share</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryButton} onPress={handleAddToCalendar}>
                            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                            <Text style={styles.secondaryButtonText}>Add to Calendar</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={styles.primaryButton} onPress={handleGoHome}>
                        <Text style={styles.primaryButtonText}>Go to Home</Text>
                    </TouchableOpacity>
                </View>

                {/* Bottom Spacer */}
                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background, // Cream
    },
    successHeader: {
        backgroundColor: colors.success,
        paddingVertical: 40,
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    checkmarkCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    successTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.textWhite,
        marginBottom: 8,
    },
    successSubtitle: {
        fontSize: 14,
        color: colors.textWhite,
        opacity: 0.9,
    },
    tokenCard: {
        backgroundColor: colors.cardBackground,
        margin: 20,
        marginBottom: 16,
        padding: 24,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: colors.primary,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    tokenLabel: {
        fontSize: 14,
        color: colors.textMuted,
        marginBottom: 8,
    },
    tokenNumber: {
        fontSize: 48,
        fontWeight: 'bold',
        color: colors.primary,
        marginBottom: 24,
    },
    qrCodeContainer: {
        alignItems: 'center',
    },
    qrCodePlaceholder: {
        width: 150,
        height: 150,
        backgroundColor: colors.inputBackground,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    qrCodeText: {
        fontSize: 12,
        color: colors.textMuted,
        textAlign: 'center',
    },
    detailsCard: {
        backgroundColor: colors.cardBackground,
        marginHorizontal: 20,
        marginBottom: 16,
        padding: 20,
        borderRadius: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    detailsTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 16,
    },
    detailRow: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    detailContent: {
        flex: 1,
        marginLeft: 12,
    },
    detailLabel: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 2,
    },
    currentToken: {
        fontSize: 12,
        color: colors.primary,
        marginTop: 4,
    },
    detailAddress: {
        fontSize: 13,
        color: colors.textBody,
        marginTop: 2,
    },
    instructionsCard: {
        backgroundColor: colors.secondary + '20', // Light Gold
        marginHorizontal: 20,
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
        borderLeftWidth: 4,
        borderLeftColor: colors.secondary,
    },
    instructionsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    instructionsTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textMain,
        marginLeft: 8,
    },
    instructionsList: {
        gap: 8,
    },
    instructionItem: {
        fontSize: 13,
        color: colors.textBody,
        lineHeight: 20,
        textDecorationLine: 'none',
    },
    actionButtons: {
        paddingHorizontal: 20,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    primaryButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    primaryButtonText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: 'bold',
    },
    secondaryButton: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: colors.cardBackground,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    secondaryButtonText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '600',
    },
});
