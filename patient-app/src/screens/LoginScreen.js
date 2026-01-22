import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, TextInput, Image, Platform, KeyboardAvoidingView, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../utils/colors';
import { useUser } from '../context/UserContext';
import { loginPatient, verifyPatientOtp, API_BASE_URL } from '../api';
import OtpModal from '../components/OtpModal';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LoginScreen({ navigation }) {
    const { updateUserData } = useUser();
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const insets = useSafeAreaInsets();

    // ... state ...

    // ... functions ...

    // ... (keep logic same)

    // OTP Modal state
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [patientId, setPatientId] = useState('');
    const [generatedOtp, setGeneratedOtp] = useState('');

    const handleSendOtp = async () => {


        // Validation
        if (!phoneNumber) {
            Alert.alert('Error', 'Please enter your phone number.');
            return;
        }

        if (phoneNumber.length < 10) {
            Alert.alert('Error', 'Please enter a valid 10-digit phone number.');
            return;
        }

        setIsLoading(true);
        try {
            // Call login API - checks if phone exists and sends OTP
            const result = await loginPatient(phoneNumber);

            // Store patient ID and OTP
            setPatientId(result.patientId);
            setGeneratedOtp(result.otp);

            // Log OTP for testing



            // Show OTP modal popup
            setShowOtpModal(true);

            // Wait a moment for modal to invoke, then show Alert
            setTimeout(() => {
                Alert.alert("OTP Sent", `Your OTP is: ${result.otp}`);
            }, 500);

        } catch (error) {
            console.error('Login error:', error);
            Alert.alert('Connection Error', 'Could not connect to server. Please check:\n1. Server is running (node server.js)\n2. Phone/PC on same WiFi\n3. Correct IP in api.js');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (otpString) => {
        try {
            // Verify OTP with backend
            const result = await verifyPatientOtp(patientId, otpString);




            // Update user context with verified user data
            updateUserData({
                name: result.fullName,
                patientId: result.patientId,
                phone: result.phoneNumber,
                email: result.email,
                age: result.age,
                gender: result.gender,
                profileImage: result.profileImage, // Sync image from DB
                isAuthenticated: true,
            });

            // Close modal
            setShowOtpModal(false);

            // Navigation is handled automatically by AppNavigator based on isAuthenticated state
            // navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        } catch (error) {
            throw error; // Let OtpModal handle the error display
        }
    };

    const handleResendOtp = async () => {
        try {

            const result = await loginPatient(phoneNumber);
            setGeneratedOtp(result.otp);

        } catch (error) {
            console.error('Resend OTP error:', error);
            throw error;
        }
    };

    return (
        <SafeAreaView style={[styles.safeArea, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardAvoidingView}
            >
                <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerLogoContainer}>
                            <Image source={require('../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
                        </View>
                        <TouchableOpacity onPress={() => navigation.goBack()}>
                            <Text style={styles.backButtonText}>Back</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Main Content */}
                    <View style={styles.content}>
                        <Text style={styles.title}>Welcome Back</Text>
                        <Text style={styles.subtitle}>Login to your account</Text>

                        {/* Form */}
                        <View style={styles.form}>
                            <Text style={styles.label}>Phone Number</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter your phone number"
                                placeholderTextColor="#999"
                                keyboardType="phone-pad"
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                maxLength={10}
                            />

                            <TouchableOpacity
                                style={[styles.sendOtpButton, isLoading && styles.disabledButton]}
                                onPress={handleSendOtp}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color={colors.white} />
                                ) : (
                                    <Text style={styles.sendOtpButtonText}>Send OTP</Text>
                                )}
                            </TouchableOpacity>

                            {/* Connection Debug Info Removed */}
                        </View>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>

            {/* OTP Modal */}
            <OtpModal
                visible={showOtpModal}
                onClose={() => setShowOtpModal(false)}
                phoneNumber={phoneNumber}
                patientId={patientId}
                onVerifySuccess={handleVerifyOtp}
                onResend={handleResendOtp}
                generatedOtp={generatedOtp}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: colors.background,
    },
    keyboardAvoidingView: {
        flex: 1,
    },
    scrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 60,
    },
    headerLogoContainer: {
        width: 50,
        height: 50,
        backgroundColor: colors.background, // Consistent with Welcome
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    headerLogo: {
        width: 30,
        height: 30,
    },
    backButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
    },
    content: {
        backgroundColor: colors.cardBackground,
        borderRadius: 20,
        padding: 24,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: colors.textBody,
        marginBottom: 30,
        textAlign: 'center',
    },
    form: {
        width: '100%',
    },
    label: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 8,
    },
    input: {
        backgroundColor: colors.inputBackground,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        color: colors.textMain,
        marginBottom: 24,
    },
    sendOtpButton: {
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
        opacity: 0.7,
    },
    sendOtpButtonText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: '700',
    },
});
