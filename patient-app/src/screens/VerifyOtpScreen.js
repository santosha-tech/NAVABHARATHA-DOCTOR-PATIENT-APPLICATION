import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert, SafeAreaView, Dimensions, StatusBar } from 'react-native';
import { colors } from '../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useLocalization } from '../context/LocalizationContext';

const { width } = Dimensions.get('window');

// OTP Input Component
const OtpInput = ({ code, setCode, isVerifying }) => {
    const inputs = useRef([]);

    const handleChange = (text, index) => {
        const newCode = [...code];
        newCode[index] = text;
        setCode(newCode);

        if (text && index < 5) {
            inputs.current[index + 1].focus();
        }
    };

    const handleKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
            inputs.current[index - 1].focus();
        }
    };

    return (
        <View style={styles.otpContainer}>
            {code.map((digit, index) => (
                <TextInput
                    key={index}
                    style={styles.otpBox}
                    keyboardType="number-pad"
                    maxLength={1}
                    value={digit}
                    onChangeText={(text) => handleChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    ref={(el) => (inputs.current[index] = el)}
                    editable={!isVerifying}
                />
            ))}
        </View>
    );
};

export default function VerifyOtpScreen({ navigation }) {
    const { verifyOtp, sendLoginOtp, tempUserData, signUp } = useUser();
    const { t } = useLocalization();
    const [otp, setOtp] = useState(['', '', '', '', '', '']); // 6 digits
    const [isVerifying, setIsVerifying] = useState(false);
    const [resendTimer, setResendTimer] = useState(30);

    useEffect(() => {
        // Countdown timer
        let interval;
        if (resendTimer > 0) {
            interval = setInterval(() => {
                setResendTimer((prev) => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [resendTimer]);


    const handleVerify = async () => {
        const otpString = otp.join('');
        if (otpString.length !== 6) {
            Alert.alert(t('error'), t('enterValidOtp'));
            return;
        }

        setIsVerifying(true);
        try {
            const res = await verifyOtp(otpString);
            if (res.success) {
                // Success! Access granted.
                // Navigation is handled by AppNavigator listening to isAuthenticated
            } else {
                Alert.alert(t('error'), res.message || t('invalidOtp'));
            }
        } catch (err) {
            Alert.alert(t('error'), t('somethingWentWrong'));
        } finally {
            setIsVerifying(false);
        }
    };

    const handleResend = async () => {
        if (!tempUserData?.phoneNumber) return;

        setIsVerifying(true);
        let res;
        try {
            res = await sendLoginOtp(tempUserData.phoneNumber);
            if (res.success) {
                setResendTimer(30);
                Alert.alert(t('success'), t('otpResent'));
            } else {
                Alert.alert(t('error'), res.message);
            }
        } catch (e) {
            Alert.alert(t('error'), e.message);
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>

                    <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color={colors.textMain} />
                    </TouchableOpacity>

                    <View style={styles.headerContainer}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.primary} />
                        </View>
                        <Text style={styles.title}>{t('verification')}</Text>
                        <Text style={styles.subtitle}>
                            {t('enterOtpSent')} {tempUserData?.phoneNumber}
                        </Text>
                    </View>

                    <View style={styles.formContainer}>
                        <OtpInput code={otp} setCode={setOtp} isVerifying={isVerifying} />

                        <TouchableOpacity
                            style={styles.verifyButton}
                            onPress={handleVerify}
                            disabled={isVerifying}
                        >
                            {isVerifying ? (
                                <ActivityIndicator color={colors.white} />
                            ) : (
                                <Text style={styles.verifyButtonText}>{t('verify')}</Text>
                            )}
                        </TouchableOpacity>

                        <View style={styles.resendContainer}>
                            <Text style={styles.resendLabel}>{t('didntReceiveCode')} </Text>
                            <TouchableOpacity
                                onPress={handleResend}
                                disabled={resendTimer > 0 || isVerifying}
                            >
                                <Text style={[styles.resendLink, resendTimer > 0 && styles.resendDisabled]}>
                                    {resendTimer > 0 ? `${t('resendIn')} ${resendTimer}s` : t('resend')}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.white,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 20,
    },
    backButton: {
        marginTop: 10,
        padding: 10,
        alignSelf: 'flex-start',
    },
    headerContainer: {
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 40,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.lightPrimary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    formContainer: {
        alignItems: 'center',
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 30,
    },
    otpBox: {
        width: (width - 40 - 50) / 6, // 6 boxes with spacing
        height: 50,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        textAlign: 'center',
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textMain,
        backgroundColor: '#FAFAFA',
    },
    verifyButton: {
        backgroundColor: colors.primary,
        width: '100%',
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
        marginBottom: 20,
    },
    verifyButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
    resendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    resendLabel: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    resendLink: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: 'bold',
    },
    resendDisabled: {
        color: colors.textSecondary,
    },
});
