import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, TextInput, ScrollView, Image, Platform, KeyboardAvoidingView, ActivityIndicator, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../utils/colors';
import { useUser } from '../context/UserContext';
import { registerPatient, verifyPatientOtp, loginPatient } from '../api';
import OtpModal from '../components/OtpModal';


import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SignUpScreen({ navigation }) {
    const { updateUserData } = useUser();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState(null); // Changed default from 'Male' to null
    const [isLoading, setIsLoading] = useState(false);
    const insets = useSafeAreaInsets();

    // OTP Modal state
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [patientId, setPatientId] = useState('');
    const [generatedOtp, setGeneratedOtp] = useState('');

    const handleResendOtp = async () => {
        try {

            const result = await loginPatient(phone);
            setGeneratedOtp(result.otp);

        } catch (error) {
            console.error('Resend OTP error:', error);
            throw error;
        }
    };

    const handleSignUp = async () => {



        // Validation
        if (!name || !phone || !age || !gender) {

            Alert.alert('Error', 'Please fill in all required fields (including Gender).');
            return;
        }

        // Mobile Number Validation
        if (phone.length !== 10) {
            Alert.alert('Error', 'Mobile number must be exactly 10 digits.');
            return;
        }
        if (!/^[6-9]\d{9}$/.test(phone)) {
            Alert.alert('Error', 'Please enter a valid mobile number starting with 6, 7, 8, or 9.');
            return;
        }
        if (/^(\d)\1{9}$/.test(phone)) {
            Alert.alert('Error', 'Mobile number cannot have the same digit repeated 10 times.');
            return;
        }

        // Age Validation
        const ageNum = Number(age);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            Alert.alert('Error', 'Please enter a valid Age between 1 and 120.');
            return;
        }

        // Email Validation (only if provided)
        if (email.length > 0) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                Alert.alert('Error', 'Please enter a valid email address.');
                return;
            }
        }


        setIsLoading(true);
        try {
            // Register patient - data is stored to database immediately
            const result = await registerPatient({
                fullName: name,
                phoneNumber: phone,
                email: email.toLowerCase(), // Ensure email is sent as lowercase
                age: Number(age),
                gender,
            });

            // Store patient ID and OTP
            setPatientId(result.patientId);
            if (result.otp) {
                setGeneratedOtp(result.otp);
            }

            // Show OTP modal popup
            setShowOtpModal(true);

        } catch (error) {
            console.error('Registration error:', error);
            Alert.alert('Error', error.message || 'Something went wrong. Please try again.');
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

                    {/* Main Card */}
                    <View style={styles.card}>
                        <Text style={styles.title}>Create Your Account</Text>
                        <Text style={styles.subtitle}>Join Navabharatha Clinic today</Text>

                        {/* Form */}
                        <View style={styles.form}>

                            {/* Name Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Name *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your full name"
                                    placeholderTextColor="#999"
                                    value={name}
                                    onChangeText={(text) => {
                                        // Only allow alphabets (uppercase and lowercase) and spaces
                                        const filteredText = text.replace(/[^a-zA-Z\s]/g, '');
                                        setName(filteredText);
                                    }}
                                />
                            </View>

                            {/* Phone Number Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Phone Number *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your phone number"
                                    placeholderTextColor="#999"
                                    keyboardType="phone-pad"
                                    value={phone}
                                    onChangeText={(text) => {
                                        // Only allow numeric input
                                        const numericText = text.replace(/[^0-9]/g, '');
                                        setPhone(numericText);
                                    }}
                                    maxLength={10}
                                />
                            </View>

                            {/* Email Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Email (Optional)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your email"
                                    placeholderTextColor="#999"
                                    keyboardType="email-address"
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                            </View>

                            {/* Age Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Age *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter your age"
                                    placeholderTextColor="#999"
                                    keyboardType="numeric"
                                    value={age}
                                    onChangeText={setAge}
                                    maxLength={3}
                                />
                            </View>

                            {/* Gender Radio Buttons */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Gender *</Text>
                                <View style={styles.radioGroup}>
                                    {['Male', 'Female', 'Other'].map((option) => (
                                        <TouchableOpacity
                                            key={option}
                                            style={styles.radioButtonContainer}
                                            onPress={() => setGender(option)}
                                        >
                                            <View style={styles.radioCircle}>
                                                {gender === option && <View style={styles.selectedRb} />}
                                            </View>
                                            <Text style={styles.radioText}>{option}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Sign Up Button */}
                            <TouchableOpacity
                                style={[styles.signUpButton, isLoading && styles.disabledButton]}
                                onPress={handleSignUp}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color={colors.white} />
                                ) : (
                                    <Text style={styles.signUpButtonText}>Sign Up</Text>
                                )}
                            </TouchableOpacity>

                        </View>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>

            {/* OTP Modal */}
            <OtpModal
                visible={showOtpModal}
                onClose={() => setShowOtpModal(false)}
                phoneNumber={phone}
                patientId={patientId}
                generatedOtp={generatedOtp}
                onVerifySuccess={handleVerifyOtp}
                onResend={handleResendOtp}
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
        maxWidth: 480,
        alignSelf: 'center',
        width: '100%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
    },
    headerLogoContainer: {
        width: 50,
        height: 50,
        backgroundColor: '#FFE4C4',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    headerLogo: {
        width: 30,
        height: 30,
    },
    backButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 20,
        padding: 24,
        // Removed shadow props as per requirement
        borderWidth: 1, // Optional: adding border to define the card area without shadow
        borderColor: '#eee',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.primary,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#555',
        textAlign: 'center',
        marginBottom: 30,
    },
    form: {
        width: '100%',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F5F5F5',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#333',
    },
    radioGroup: {
        marginTop: 5,
    },
    radioButtonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    radioCircle: {
        height: 20,
        width: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#000',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    selectedRb: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#000',
    },
    radioText: {
        fontSize: 16,
        color: '#000',
    },
    signUpButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
    },
    disabledButton: {
        opacity: 0.7,
    },
    signUpButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
});
