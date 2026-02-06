import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Dimensions, Alert, ActivityIndicator, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import { updateDoctorPushToken } from '../api';
import { registerForPushNotificationsAsync } from '../utils/NotificationService';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ContactModal from '../components/ContactModal';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
    const { login } = useDoctorAuth();
    const [userId, setUserId] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [contactModalVisible, setContactModalVisible] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const passwordInputRef = useRef(null);

    const handleSignIn = async () => {
        if (!userId || !password) {
            Alert.alert('Error', 'Please enter both User ID and Password');
            return;
        }

        setLoading(true);
        try {
            const result = await login(userId.trim(), password);
            console.log("Login result:", JSON.stringify(result, null, 2));

            if (result.isTempPassword) {
                console.log("Navigating to ResetPassword");
                navigation.navigate('ResetPassword', { userId: result.userId });
            } else if (!result.doctor) {
                // If NO profile object (even if DoctorId exists but is orphaned), go to Registration
                console.log("Navigating to Registration (No Profile Found)");
                navigation.navigate('Registration', { userId: result.userId });
            } else {
                console.log("Navigating to Dashboard");

                // 🔥 Fix: Register Push Token AFTER Login Success
                if (result.doctorId) {
                    try {
                        console.log("Starting Push Token Registration...");
                        const token = await registerForPushNotificationsAsync();
                        console.log("Push Token Generated:", token);
                        if (token) {
                            await updateDoctorPushToken(result.doctorId, token, Platform.OS);
                            console.log("Push Token Sent to Backend");
                        }
                    } catch (err) {
                        console.error("Push Token Registration Failed:", err);
                        Alert.alert(
                            "Notification Setup Warning",
                            "Notifications may not work properly. Please enable notification permissions in your device settings.",
                            [{ text: "OK" }]
                        );
                    }
                }

                // FIX: Navigation is handled automatically by AppNavigator when 'doctor' state updates in Context
                console.log("Context updated, AppNavigator should switch to Dashboard stack automatically.");
            }
        } catch (error) {
            console.error("Login Error:", error);
            Alert.alert('Login Failed', 'Invalid User ID or Password');
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = () => {
        setContactModalVisible(true);
    };

    const handleBack = () => {
        navigation.goBack();
    };

    return (
        <ScreenWrapper>
            <Header />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.mainContent}>

                    {/* Login Card */}
                    <View style={styles.loginCard}>
                        <Text style={styles.welcomeText}>Welcome Back</Text>
                        <Text style={styles.subtitle}>Sign in to your account</Text>

                        {/* User ID Input */}
                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>User ID</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter your user ID"
                                placeholderTextColor={colors.textMuted}
                                value={userId}
                                onChangeText={setUserId}
                                autoCapitalize="none"
                                returnKeyType="next"
                                onSubmitEditing={() => passwordInputRef.current?.focus()}
                                blurOnSubmit={false}
                            />
                        </View>

                        {/* Password Input */}
                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Password</Text>
                            <View style={styles.passwordInputWrapper}>
                                <TextInput
                                    style={styles.passwordInput}
                                    placeholder="Enter your password"
                                    placeholderTextColor={colors.textMuted}
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    ref={passwordInputRef}
                                    returnKeyType="done"
                                    onSubmitEditing={handleSignIn}
                                />
                                <TouchableOpacity
                                    style={styles.eyeIcon}
                                    onPressIn={() => setShowPassword(true)}
                                    onPressOut={() => setShowPassword(false)}
                                >
                                    <Feather
                                        name={showPassword ? "eye" : "eye-off"}
                                        size={20}
                                        color={colors.textSecondary}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Forgot Password Link */}
                        <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPasswordContainer}>
                            <Text style={styles.forgotPasswordText}>Forgot password?</Text>
                        </TouchableOpacity>

                        {/* Sign In Button */}
                        <TouchableOpacity
                            style={[styles.signInButton, loading && styles.signInButtonDisabled]}
                            onPress={handleSignIn}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color={colors.textMain} />
                            ) : (
                                <Text style={styles.signInButtonText}>Sign In</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                </View>
            </ScrollView>

            {/* Back Button */}
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Feather name="arrow-left" size={24} color={colors.buttonText} />
            </TouchableOpacity>

            <ContactModal
                visible={contactModalVisible}
                onClose={() => setContactModalVisible(false)}
            />

            <Footer />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        flexGrow: 1,
        backgroundColor: '#E0F2F1',
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 40,
        paddingBottom: 100,
        justifyContent: 'center',
    },
    loginCard: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: colors.cardBackground,
        borderRadius: 20,
        padding: 32,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        borderWidth: 1,
        borderColor: colors.border,
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        color: colors.textBody,
        textAlign: 'center',
        marginBottom: 32,
    },
    inputContainer: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 8,
    },
    input: {
        backgroundColor: colors.inputBackground,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: colors.textMain,
    },
    passwordInputWrapper: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
    },
    passwordInput: {
        flex: 1,
        backgroundColor: colors.inputBackground,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingRight: 48,
        fontSize: 15,
        color: colors.textMain,
    },
    eyeIcon: {
        position: 'absolute',
        right: 12,
        padding: 8,
    },
    forgotPasswordContainer: {
        alignItems: 'flex-end',
        marginBottom: 24,
    },
    forgotPasswordText: {
        fontSize: 14,
        color: colors.accent,
        fontWeight: '500',
    },
    signInButton: {
        backgroundColor: colors.buttonPrimary,
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    signInButtonText: {
        color: colors.buttonText,
        fontSize: 16,
        fontWeight: '700',
    },
    signInButtonDisabled: {
        opacity: 0.6,
    },
    backButton: {
        position: 'absolute',
        bottom: 70,
        left: 24,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: colors.secondary,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
        borderWidth: 1,
        borderColor: colors.primary,
    },
});

export default LoginScreen;
