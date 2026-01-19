import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { registerClinic } from '../api';
import { useClinic } from '../contexts/ClinicContext';

import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { colors } from '../utils/colors';

const RegistrationScreen = ({ navigation, route }) => {
    const { userId } = route.params || {}; // Get userId from navigation params
    const { completeRegistration } = useDoctorAuth();
    const { setProfilePhoto } = useClinic();

    // Personal Information
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [email, setEmail] = useState('');

    // Professional Details
    const [specialization, setSpecialization] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');

    // Clinic Details
    const [clinicName, setClinicName] = useState('');
    const [clinicAddress, setClinicAddress] = useState('');

    // Validation State
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    // --- Validation Logic ---
    const validate = () => {
        let newErrors = {};

        // 1. Full Name: Alphabets and single spaces only, min 3 chars
        if (!fullName.trim()) {
            newErrors.fullName = "Full Name is required";
        } else if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(fullName) || fullName.length < 3) {
            newErrors.fullName = "Name should contain only letters and spaces (min 3 chars).";
        }

        // 2. Phone: 10 digits, starts with 6-9
        if (!phoneNumber) {
            newErrors.phoneNumber = "Phone number is required";
        } else if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
            newErrors.phoneNumber = "Enter a valid 10-digit Indian mobile number.";
        }

        // 3. Email: Lowercase, valid format
        if (!email) {
            newErrors.email = "Email is required";
        } else if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
            newErrors.email = "Enter a valid email address in lowercase.";
        }

        // 4. Specialization: Required
        if (!specialization.trim()) newErrors.specialization = "Specialization is required";

        // 5. Clinic Name: Required
        if (!clinicName.trim()) newErrors.clinicName = "Clinic Name is required";

        // 6. Clinic Address: Required
        if (!clinicAddress.trim()) newErrors.clinicAddress = "Clinic Address is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Run validation on change
    React.useEffect(() => {
        validate();
    }, [fullName, phoneNumber, email, specialization, clinicName, clinicAddress]);

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
    };

    const isFormValid = Object.keys(errors).length === 0 &&
        fullName && phoneNumber && email && specialization && clinicName && clinicAddress;

    // Clinic Hours
    const [morningStart, setMorningStart] = useState('09:00');
    const [morningEnd, setMorningEnd] = useState('13:00');
    const [eveningStart, setEveningStart] = useState('17:00');
    const [eveningEnd, setEveningEnd] = useState('21:00');
    const [maxTokens, setMaxTokens] = useState('1');

    // Profile Photo
    const [profilePhotoUri, setProfilePhotoUri] = useState(null);
    const [profilePhotoBase64, setProfilePhotoBase64] = useState(null);

    const [loading, setLoading] = useState(false);

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Required', 'Please allow access to your photo library to upload a profile photo.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            aspect: [1, 1],
            quality: 0.5, // Reduced quality for base64
            base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setProfilePhotoUri(result.assets[0].uri);
            setProfilePhotoBase64(`data:image/jpeg;base64,${result.assets[0].base64}`);
        }
    };

    const handleSubmit = async () => {
        if (!validate()) {
            Alert.alert('Error', 'Please correct the errors before submitting.');
            setTouched({
                fullName: true, phoneNumber: true, email: true,
                specialization: true, clinicName: true, clinicAddress: true
            });
            return;
        }

        if (!userId) {
            Alert.alert('Error', 'User ID not found. Please login again.');
            navigation.navigate('Login');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                userId,
                fullName,
                phoneNumber,
                email,
                specialization,
                licenseNumber,
                clinicName,
                clinicAddress,
                morningStart,
                morningEnd,
                eveningStart,
                eveningEnd,
                maxTokens,
                profileImage: profilePhotoBase64 // Send base64 image
            };

            const result = await registerClinic(payload);
            // result: { status, message, doctorId }

            // Save profile photo to context if uploaded
            if (profilePhotoUri) {
                setProfilePhoto(profilePhotoUri);
            }

            // Registration Succeeded at Backend
            try {
                // Attempt to auto-login/refresh profile
                await completeRegistration(payload);
            } catch (postRegError) {
                console.log("Post-registration refresh failed, but registration succeeded.", postRegError);
                // Even if refresh fails, we should try to navigate or at least not show "Registration Failed"
                // The AppNavigator tracks 'doctor' state. If refresh failed, 'doctor' might be null.
                // We can manually force a simple non-blocking refresh or alert success.
            }

            // Success Message
            Alert.alert('Success', "Clinic registered! Redirecting...");


        } catch (error) {
            Alert.alert('Registration Failed', error.message || 'Failed to register clinic');
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        navigation.goBack();
    };

    return (
        <ScreenWrapper>
            <Header />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.mainContent}>

                    {/* Registration Card */}
                    <View style={styles.registrationCard}>
                        <Text style={styles.title}>Register Your Clinic</Text>
                        <Text style={styles.subtitle}>Enter your professional details to get started</Text>

                        {/* Profile Photo Upload Section */}
                        <View style={styles.photoSection}>
                            <Text style={styles.photoLabel}>Profile Photo (Optional)</Text>
                            <TouchableOpacity style={styles.photoUploadButton} onPress={pickImage}>
                                {profilePhotoUri ? (
                                    <Image source={{ uri: profilePhotoUri }} style={styles.profilePhotoPreview} />
                                ) : (
                                    <View style={styles.photoPlaceholder}>
                                        <Feather name="camera" size={32} color="#718096" />
                                        <Text style={styles.photoPlaceholderText}>Upload Photo</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Personal Information Section */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>👤</Text>
                            <Text style={styles.sectionTitle}>Personal Information</Text>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Full Name <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.input, touched.fullName && errors.fullName && styles.inputError]}
                                placeholder="Dr. Full Name"
                                placeholderTextColor="#A0AEC0"
                                value={fullName}
                                onChangeText={setFullName}
                                onBlur={() => handleBlur('fullName')}
                            />
                            {touched.fullName && errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Phone Number <Text style={styles.required}>*</Text></Text>
                            <View style={[styles.phoneInputContainer, touched.phoneNumber && errors.phoneNumber && styles.inputError]}>
                                <Text style={styles.countryCode}>+91</Text>
                                <TextInput
                                    style={styles.phoneInput}
                                    placeholder="9876543210"
                                    placeholderTextColor="#A0AEC0"
                                    value={phoneNumber}
                                    onChangeText={(text) => setPhoneNumber(text.replace(/[^0-9]/g, ''))}
                                    keyboardType="phone-pad"
                                    maxLength={10}
                                    onBlur={() => handleBlur('phoneNumber')}
                                />
                            </View>
                            {touched.phoneNumber && errors.phoneNumber && <Text style={styles.errorText}>{errors.phoneNumber}</Text>}
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.input, touched.email && errors.email && styles.inputError]}
                                placeholder="doctor@example.com"
                                placeholderTextColor="#A0AEC0"
                                value={email}
                                onChangeText={(text) => setEmail(text.toLowerCase())}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onBlur={() => handleBlur('email')}
                            />
                            {touched.email && errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
                        </View>

                        {/* Professional Details Section */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>🩺</Text>
                            <Text style={styles.sectionTitle}>Professional Details</Text>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Specialization <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.input, touched.specialization && errors.specialization && styles.inputError]}
                                placeholder="e.g., General Physician, Cardiologist"
                                placeholderTextColor="#A0AEC0"
                                value={specialization}
                                onChangeText={setSpecialization}
                                onBlur={() => handleBlur('specialization')}
                            />
                            {touched.specialization && errors.specialization && <Text style={styles.errorText}>{errors.specialization}</Text>}
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>License Number (Optional)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="MCI-XXXXX-XXXX"
                                placeholderTextColor="#A0AEC0"
                                value={licenseNumber}
                                onChangeText={setLicenseNumber}
                            />
                        </View>

                        {/* Clinic Details Section */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>🏥</Text>
                            <Text style={styles.sectionTitle}>Clinic Details</Text>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Clinic Name <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.input, touched.clinicName && errors.clinicName && styles.inputError]}
                                placeholder="Your Clinic Name"
                                placeholderTextColor="#A0AEC0"
                                value={clinicName}
                                onChangeText={setClinicName}
                                onBlur={() => handleBlur('clinicName')}
                            />
                            {touched.clinicName && errors.clinicName && <Text style={styles.errorText}>{errors.clinicName}</Text>}
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Clinic Address <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.input, touched.clinicAddress && errors.clinicAddress && styles.inputError]}
                                placeholder="Full clinic address with city and pincode"
                                placeholderTextColor="#A0AEC0"
                                value={clinicAddress}
                                onChangeText={setClinicAddress}
                                multiline
                                onBlur={() => handleBlur('clinicAddress')}
                            />
                            {touched.clinicAddress && errors.clinicAddress && <Text style={styles.errorText}>{errors.clinicAddress}</Text>}
                        </View>

                        {/* Clinic Hours Section */}
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>🕒</Text>
                            <Text style={styles.sectionTitle}>Clinic Hours</Text>
                        </View>

                        <Text style={styles.subLabel}>Morning Shift</Text>
                        <View style={styles.row}>
                            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                                <Text style={styles.label}>Start</Text>
                                <TextInput
                                    style={styles.input}
                                    value={morningStart}
                                    onChangeText={setMorningStart}
                                    placeholder="09:00"
                                />
                            </View>
                            <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                                <Text style={styles.label}>End</Text>
                                <TextInput
                                    style={styles.input}
                                    value={morningEnd}
                                    onChangeText={setMorningEnd}
                                    placeholder="13:00"
                                />
                            </View>
                        </View>

                        <Text style={styles.subLabel}>Evening Shift</Text>
                        <View style={styles.row}>
                            <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                                <Text style={styles.label}>Start</Text>
                                <TextInput
                                    style={styles.input}
                                    value={eveningStart}
                                    onChangeText={setEveningStart}
                                    placeholder="17:00"
                                />
                            </View>
                            <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                                <Text style={styles.label}>End</Text>
                                <TextInput
                                    style={styles.input}
                                    value={eveningEnd}
                                    onChangeText={setEveningEnd}
                                    placeholder="21:00"
                                />
                            </View>
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Max Tokens Per Slot (5 mins)</Text>
                            <TextInput
                                style={styles.input}
                                value={maxTokens}
                                onChangeText={setMaxTokens}
                                keyboardType="numeric"
                            />
                        </View>

                        {/* Submit Button */}
                        <TouchableOpacity
                            style={[styles.submitButton, (loading || !isFormValid) && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading || !isFormValid}
                        >
                            {loading ? (
                                <Text style={styles.submitButtonText}>Registering...</Text>
                            ) : (
                                <Text style={styles.submitButtonText}>Submit</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Back Button */}
                    <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                        <Text style={styles.backArrow}>←</Text>
                    </TouchableOpacity>

                </View>
            </ScrollView>
            <Footer />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        flexGrow: 1,
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 100,
    },
    registrationCard: {
        width: '100%',
        maxWidth: 450,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    title: {
        fontSize: 24,
        fontWeight: '600',
        color: '#1A202C',
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        color: '#4A5568',
        textAlign: 'center',
        marginBottom: 24,
    },
    photoSection: {
        alignItems: 'center',
        marginBottom: 24,
    },
    photoLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 12,
    },
    photoUploadButton: {
        width: 120,
        height: 120,
        borderRadius: 60,
        overflow: 'hidden',
    },
    profilePhotoPreview: {
        width: '100%',
        height: '100%',
        borderRadius: 60,
    },
    photoPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#F7FAFC',
        borderWidth: 2,
        borderColor: '#E2E8F0',
        borderStyle: 'dashed',
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    photoPlaceholderText: {
        fontSize: 12,
        color: '#718096',
        marginTop: 8,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 16,
    },
    sectionIcon: {
        fontSize: 18,
        marginRight: 8,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain, // was '#FF5500'
    },
    inputContainer: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 8,
    },
    required: {
        color: colors.error, // was '#FF5500'
    },
    input: {
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: '#2D3748',
    },
    phoneInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
    },
    countryCode: {
        paddingHorizontal: 16,
        fontSize: 15,
        color: '#2D3748',
        fontWeight: '600',
    },
    phoneInput: {
        flex: 1,
        paddingVertical: 12,
        paddingRight: 16,
        fontSize: 15,
        color: '#2D3748',
    },
    submitButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    submitButtonText: {
        color: colors.buttonText, // Dark Teal on Gold
        fontSize: 16,
        fontWeight: '600',
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    backButton: {
        position: 'absolute',
        bottom: 40,
        left: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.secondary, // Gold
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 8,
    },
    backArrow: {
        fontSize: 24,
        color: colors.textMain, // Dark Teal on Gold
        fontWeight: 'bold',
    },
    row: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    subLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#718096',
        marginBottom: 8,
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
    }
});

export default RegistrationScreen;
