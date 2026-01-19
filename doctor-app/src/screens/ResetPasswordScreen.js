import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { doctorResetPassword } from '../api';
import { colors } from '../utils/colors';

const ResetPasswordScreen = ({ navigation, route }) => {
    const { userId } = route.params || {}; // Get userId from navigation params
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleResetPassword = async () => {
        if (!newPassword || !confirmPassword) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }

        if (!userId) {
            Alert.alert('Error', 'User ID not found. Please login again.');
            navigation.navigate('Login');
            return;
        }

        setLoading(true);
        try {
            await doctorResetPassword(userId, newPassword);
            Alert.alert('Success', 'Password updated. Please log in again.');
            navigation.navigate('Login');
        } catch (error) {
            Alert.alert('Reset Failed', error.message || 'Failed to reset password');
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

                    {/* Reset Password Card */}
                    <View style={styles.resetCard}>
                        <Text style={styles.title}>Reset Password</Text>
                        <Text style={styles.subtitle}>Create a new password for your account</Text>

                        {/* New Password Input */}
                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>New Password</Text>
                            <View style={styles.passwordInputWrapper}>
                                <TextInput
                                    style={styles.passwordInput}
                                    placeholder="Enter new password"
                                    placeholderTextColor="#A0AEC0"
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    secureTextEntry={!showNewPassword}
                                    autoCapitalize="none"
                                />
                                <TouchableOpacity
                                    style={styles.eyeIcon}
                                    onPressIn={() => setShowNewPassword(true)}
                                    onPressOut={() => setShowNewPassword(false)}
                                >
                                    <Feather
                                        name={showNewPassword ? "eye" : "eye-off"}
                                        size={20}
                                        color="#718096"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Confirm Password Input */}
                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Confirm Password</Text>
                            <View style={styles.passwordInputWrapper}>
                                <TextInput
                                    style={styles.passwordInput}
                                    placeholder="Confirm new password"
                                    placeholderTextColor="#A0AEC0"
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    secureTextEntry={!showConfirmPassword}
                                    autoCapitalize="none"
                                />
                                <TouchableOpacity
                                    style={styles.eyeIcon}
                                    onPressIn={() => setShowConfirmPassword(true)}
                                    onPressOut={() => setShowConfirmPassword(false)}
                                >
                                    <Feather
                                        name={showConfirmPassword ? "eye" : "eye-off"}
                                        size={20}
                                        color="#718096"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Reset Password Button */}
                        <TouchableOpacity
                            style={[styles.resetButton, loading && styles.resetButtonDisabled]}
                            onPress={handleResetPassword}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.resetButtonText}>Reset Password</Text>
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
        paddingTop: 40,
        paddingBottom: 100,
        justifyContent: 'center',
    },
    resetCard: {
        width: '100%',
        maxWidth: 400,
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
        marginBottom: 32,
    },
    inputContainer: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2D3748',
        marginBottom: 8,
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
    passwordInputWrapper: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
    },
    passwordInput: {
        flex: 1,
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingRight: 48,
        fontSize: 15,
        color: '#2D3748',
    },
    eyeIcon: {
        position: 'absolute',
        right: 12,
        padding: 8,
    },
    resetButton: {
        backgroundColor: colors.buttonPrimary,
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
    resetButtonText: {
        color: colors.buttonText,
        fontSize: 16,
        fontWeight: '600',
    },
    resetButtonDisabled: {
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
});

export default ResetPasswordScreen;
