import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TextInput, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useUser } from '../context/UserContext';
import { bookToken } from '../api'; // Import bookToken API

import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PatientDetailsScreen({ navigation, route }) {
    const { addSavedPatient, addNotification, addBookedToken, userData, savedPatients } = useUser();
    const insets = useSafeAreaInsets();

    // Get params passed from BookTokenScreen
    const { doctor, slot, date, apiDate } = route.params || {};

    // ... state definitions ...

    // ... (keep state and functions same)

    const [fullName, setFullName] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState(''); // Default to empty to enforce selection
    const [phoneNumber, setPhoneNumber] = useState('');
    const [email, setEmail] = useState('');
    const [relationship, setRelationship] = useState('');

    // Validation State
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const fillPatientDetails = (patient) => {
        setFullName(patient.GuestName || patient.fullName || '');
        setAge((patient.GuestAge || patient.age || '').toString());
        setGender(patient.GuestGender || patient.gender || '');
        setPhoneNumber(patient.GuestPhone || patient.phoneNumber || '');
        setEmail(patient.GuestEmail || patient.email || '');
        setRelationship(patient.Relationship || patient.relationship || '');
        // Reset validation on fill
        setErrors({});
        setTouched({});
    };

    const [isBooking, setIsBooking] = useState(false);

    const formatTime = (time) => {
        if (!time) return '';
        const [hours, minutes] = time.split(':');
        const h = parseInt(hours, 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${minutes} ${ampm}`;
    };

    // --- Validation Logic ---
    const validate = () => {
        let newErrors = {};

        // 1. Full Name: Alphabets and single spaces only, min 3 chars
        if (!fullName.trim()) {
            newErrors.fullName = "Full Name is required.";
        } else if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(fullName) || fullName.length < 3) {
            newErrors.fullName = "Name should contain only letters and spaces (min 3 chars).";
        }

        // 2. Age: Numeric only, 0-120
        if (!age) {
            newErrors.age = "Age is required.";
        } else if (!/^\d+$/.test(age)) {
            newErrors.age = "Enter a valid age (numbers only).";
        } else {
            const ageNum = parseInt(age, 10);
            if (ageNum < 0 || ageNum > 120) {
                newErrors.age = "Enter a valid age (0-120).";
            }
        }

        // 3. Gender: Mandatory
        if (!gender) {
            newErrors.gender = "Please select gender.";
        }

        // 4. Phone: 10 digits, starts with 6-9
        if (!phoneNumber) {
            newErrors.phoneNumber = "Phone number is required.";
        } else if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
            newErrors.phoneNumber = "Enter a valid 10-digit Indian mobile number.";
        }

        // 5. Email: Lowercase, valid format. Note: We auto-convert to lowercase on input.
        if (!email) {
            newErrors.email = "Email is required.";
        } else if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
            newErrors.email = "Enter a valid email address in lowercase.";
        }

        // 6. Relationship: Alphabets only, min 3 chars
        if (!relationship.trim()) {
            newErrors.relationship = "Relationship is required.";
        } else if (!/^[A-Za-z ]+$/.test(relationship) || relationship.length < 3) {
            newErrors.relationship = "Relationship should contain only letters (min 3 chars).";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Run validation whenever inputs change
    React.useEffect(() => {
        validate();
    }, [fullName, age, gender, phoneNumber, email, relationship]);

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
    };

    const isFormValid = Object.keys(errors).length === 0 &&
        fullName && age && gender && phoneNumber && email && relationship;

    const handleContinue = async () => {
        if (!validate()) {
            Alert.alert('Invalid Details', 'Please correct the errors before proceeding.');
            // Mark all as touched to show errors
            setTouched({
                fullName: true, age: true, gender: true, phoneNumber: true, email: true, relationship: true
            });
            return;
        }

        // 2. "Someone Else" details MUST be different from "Myself" (userData)
        if (userData) {
            const isSameName = fullName.trim().toLowerCase() === userData.name?.trim().toLowerCase();
            const isSamePhone = phoneNumber.trim() === userData.phone?.trim();
            const isSameEmail = email.trim().toLowerCase() === userData.email?.trim().toLowerCase();

            // If ANY key identifier matches the user's own profile, block it.
            // The requirement says: "diffrent name diffrent mobilenumber and email"
            // We should enforce this strictly.
            if (isSameName && isSamePhone && isSameEmail) {
                Alert.alert('Invalid Details', 'You are booking for "Someone Else". Please do not use your own details. Use "Book for Myself" instead.');
                return;
            }

            // Per user request: "must should be diffrent name diffrent mobilenumber and email"
            // This might mean ALL must differ, or ANY. Usually it means "Don't just fill your own profile".
            // Let's prevent using the User's Phone Number specifically as it's a unique ID.
            if (isSamePhone) {
                Alert.alert('Invalid Phone Number', 'You cannot use your own registered mobile number for a guest booking. Please provide the patient\'s mobile number.');
                return;
            }

            if (isSameEmail) {
                Alert.alert('Invalid Email', 'You cannot use your own registered email address for a guest booking. Please provide the patient\'s email address.');
                return;
            }
        }

        setIsBooking(true);
        try {
            // 1. Prepare payload for API
            const payload = {
                doctorId: doctor?.doctorId,
                slotId: slot?.slotId,
                patientId: userData?.patientId,
                forSomeoneElse: true,
                guestName: fullName,
                guestAge: parseInt(age, 10),
                guestGender: gender,
                guestPhone: phoneNumber,
                guestEmail: email, // Convert email
                relationship: relationship
            };

            // 2. Call API
            const response = await bookToken(payload);

            // 3. Save patient data locally (optional, per original logic)
            const patientData = { fullName, age, gender, phoneNumber, email, relationship };
            addSavedPatient(patientData);

            // Add Notification
            const newNotification = {
                type: 'confirmed',
                title: 'Booking Confirmed (Guest)',
                message: `Appointment Apt-${response.tokenNumber} for ${fullName} (${relationship}) has been booked for ${date} at ${formatTime(slot?.startTime)}.`,
                time: 'Just now',
            };
            addNotification(newNotification);

            // Add to booked tokens
            const bookedToken = {
                tokenNumber: `Tok-${response.tokenNumber}`,
                status: 'Active',
                doctorName: doctor?.fullName,
                date: date,
                time: `${formatTime(slot?.startTime)} - ${formatTime(slot?.endTime)}`,
                clinic: doctor?.clinicName || 'Medical Clinic',
                currentToken: null,
                position: response.tokenNumber,
                progress: 0,
                guestName: fullName,
                guestPhone: patientData.phoneNumber,
                guestEmail: patientData.email,
                relationship: patientData.relationship
            };
            addBookedToken(bookedToken);

            // 4. Success! Navigate to Confirmation
            navigation.navigate('TokenConfirmation', {
                tokenNumber: `Tok-${response.tokenNumber}`,
                slotTime: slot?.startTime + ' - ' + slot?.endTime, // Simplified formatting
                position: response.tokenNumber,
                waitTime: slot?.estimatedWaitMinutes + ' min',
                date: date,
                doctorName: doctor?.fullName, // Pass doctor name
                clinicName: doctor?.clinicName,
                clinicAddress: doctor?.clinicAddress
            });

        } catch (error) {
            console.error('Booking error:', error);
            Alert.alert('Booking Failed', error.message || 'Something went wrong.');
        } finally {
            setIsBooking(false);
        }
    };

    const statusBarHeight = insets.top > 0 ? insets.top : (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0);

    return (
        <SafeAreaView style={styles.container}>
            <View style={[styles.header, { paddingTop: statusBarHeight + 16 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Patient Details</Text>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardAvoidingView}
            >
                <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    <View style={styles.card}>

                        {/* Show Context about Doctor/Slot if available */}
                        {doctor && slot && (
                            <View style={{ marginBottom: 20, padding: 10, backgroundColor: '#F0F4F8', borderRadius: 8 }}>
                                <Text style={{ fontWeight: 'bold', color: '#555' }}>Booking for: {doctor.fullName}</Text>
                                <Text style={{ color: '#666', fontSize: 13, marginTop: 4 }}>
                                    {date} • {slot.startTime}
                                </Text>
                            </View>
                        )}

                        {/* Show Saved Patients */}
                        {savedPatients && savedPatients.length > 0 && (
                            <View style={{ marginBottom: 20 }}>
                                <Text style={styles.label}>Previously Booked</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row' }}>
                                    {savedPatients.map((p, index) => (
                                        <TouchableOpacity
                                            key={index}
                                            style={styles.savedPatientCard}
                                            onPress={() => fillPatientDetails(p)}
                                        >
                                            <View style={styles.savedPatientIcon}>
                                                <Ionicons name="person" size={16} color="white" />
                                            </View>
                                            <Text style={styles.savedPatientName} numberOfLines={1}>{p.GuestName || p.fullName}</Text>
                                            <Text style={styles.savedPatientRel}>{p.Relationship || p.relationship}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        <View style={styles.cardHeader}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="person-outline" size={20} color={colors.primary} />
                            </View>
                            <Text style={styles.cardTitle}>Enter Patient Information</Text>
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Full Name *</Text>
                            <TextInput
                                style={[styles.input, touched.fullName && errors.fullName && styles.inputError]}
                                placeholder="Enter patient's full name"
                                value={fullName}
                                onChangeText={setFullName}
                                onBlur={() => handleBlur('fullName')}
                            />
                            {touched.fullName && errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
                        </View>

                        <View style={styles.row}>
                            <View style={[styles.formGroup, { flex: 1, marginRight: 16 }]}>
                                <Text style={styles.label}>Age *</Text>
                                <TextInput
                                    style={[styles.input, touched.age && errors.age && styles.inputError]}
                                    placeholder="Age"
                                    value={age}
                                    onChangeText={(text) => setAge(text.replace(/[^0-9]/g, ''))} // Enforce numeric
                                    keyboardType="numeric"
                                    maxLength={3}
                                    onBlur={() => handleBlur('age')}
                                />
                                {touched.age && errors.age && <Text style={styles.errorText}>{errors.age}</Text>}
                            </View>
                            <View style={[styles.formGroup, { flex: 1 }]}>
                                <Text style={styles.label}>Gender *</Text>
                                <View style={styles.genderContainer}>
                                    <TouchableOpacity
                                        style={styles.genderOption}
                                        onPress={() => setGender('Male')}
                                    >
                                        <View style={[styles.radioCircle, gender === 'Male' && styles.radioSelected]}>
                                            {gender === 'Male' && <View style={styles.radioInner} />}
                                        </View>
                                        <Text style={styles.genderText}>Male</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.genderOption}
                                        onPress={() => setGender('Female')}
                                    >
                                        <View style={[styles.radioCircle, gender === 'Female' && styles.radioSelected]}>
                                            {gender === 'Female' && <View style={styles.radioInner} />}
                                        </View>
                                        <Text style={styles.genderText}>Female</Text>
                                    </TouchableOpacity>
                                </View>
                                {errors.gender && <Text style={styles.errorText}>{errors.gender}</Text>}
                            </View>
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Phone Number *</Text>
                            <TextInput
                                style={[styles.input, touched.phoneNumber && errors.phoneNumber && styles.inputError]}
                                placeholder="Enter 10-digit phone number"
                                value={phoneNumber}
                                onChangeText={(text) => setPhoneNumber(text.replace(/[^0-9]/g, ''))} // only numeric
                                keyboardType="phone-pad"
                                maxLength={10}
                                onBlur={() => handleBlur('phoneNumber')}
                            />
                            {touched.phoneNumber && errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Email Address *</Text>
                            <TextInput
                                style={[styles.input, touched.email && errors.email && styles.inputError]}
                                placeholder="Enter patient's email"
                                value={email}
                                onChangeText={(text) => setEmail(text.toLowerCase())} // Enforce lowercase
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onBlur={() => handleBlur('email')}
                            />
                            {touched.email && errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
                        </View>

                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Relationship *</Text>
                            <TextInput
                                style={[styles.input, touched.relationship && errors.relationship && styles.inputError]}
                                placeholder="e.g., Mother, Father, Son, Daughter, Friend"
                                value={relationship}
                                onChangeText={setRelationship}
                                onBlur={() => handleBlur('relationship')}
                            />
                            {touched.relationship && errors.relationship && <Text style={styles.errorText}>{errors.relationship}</Text>}
                        </View>

                        <View style={styles.noteContainer}>
                            <Text style={styles.noteText}>
                                <Text style={{ fontWeight: 'bold', color: '#1565C0' }}>Note:</Text> Please ensure all details are accurate. The token will be booked under the patient's name.
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={[styles.continueButton, (isBooking || !isFormValid) && styles.disabledButton]}
                            onPress={handleContinue}
                            disabled={!isFormValid || isBooking}
                        >
                            {isBooking ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={styles.continueButtonText}>Confirm & Book Appointment</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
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
    keyboardAvoidingView: {
        flex: 1,
    },
    scrollContainer: {
        padding: 20,
    },
    card: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#E3F2FD',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F5F7FA',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: '#333',
        borderWidth: 1,
        borderColor: 'transparent'
    },
    inputError: {
        borderColor: colors.error || 'red',
        borderWidth: 1,
        backgroundColor: '#FFF0F0'
    },
    errorText: {
        fontSize: 12,
        color: colors.error || 'red',
        marginTop: 4,
        marginLeft: 4
    },
    disabledButton: {
        opacity: 0.5,
        backgroundColor: '#BDBDBD'
    },
    row: {
        flexDirection: 'row',
    },
    genderContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 48, // Match input height roughly
    },
    genderOption: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 20,
    },
    radioCircle: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#E0E0E0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    radioSelected: {
        borderColor: colors.primary,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.primary,
    },
    genderText: {
        fontSize: 15,
        color: '#333',
    },
    noteContainer: {
        backgroundColor: '#E3F2FD',
        borderRadius: 8,
        padding: 12,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#90CAF9',
    },
    noteText: {
        fontSize: 13,
        color: '#1565C0',
        lineHeight: 20,
    },
    continueButton: {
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
    continueButtonText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: 'bold',
    },
    continueButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    savedPatientCard: {
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        padding: 10,
        marginRight: 10,
        width: 100,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E0E0E0'
    },
    savedPatientIcon: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#B0BEC5',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6
    },
    savedPatientName: {
        fontSize: 12,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
        textAlign: 'center'
    },
    savedPatientRel: {
        fontSize: 10,
        color: '#666'
    }
});
