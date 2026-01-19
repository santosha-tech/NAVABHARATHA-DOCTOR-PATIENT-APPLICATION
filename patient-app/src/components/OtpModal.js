import React, { useState, useRef } from 'react';
import {
    Modal,
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Alert,
    Animated,
} from 'react-native';
import { colors } from '../utils/colors';

export default function OtpModal({ visible, onClose, phoneNumber, patientId, onVerifySuccess, onResend, generatedOtp }) {
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [isLoading, setIsLoading] = useState(false);
    const inputs = useRef([]);
    const scaleAnim = useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        if (visible) {
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }).start();
        } else {
            scaleAnim.setValue(0);
        }
    }, [visible]);

    const handleChangeText = (text, index) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        // Auto-focus next input
        if (text && index < 5) {
            inputs.current[index + 1].focus();
        }
    };

    const handleKeyPress = (e, index) => {
        // Handle backspace to focus previous input
        if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
            inputs.current[index - 1].focus();
        }
    };

    const handleVerify = async () => {
        const otpString = otp.join('');
        if (otpString.length < 6) {
            Alert.alert('Error', 'Please enter the complete 6-digit OTP.');
            return;
        }

        setIsLoading(true);
        try {
            // Call the verification function passed from parent
            await onVerifySuccess(otpString);
            // Reset OTP inputs
            setOtp(['', '', '', '', '', '']);
        } catch (error) {
            Alert.alert('Error', error.message || 'Invalid OTP');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        if (onResend) {
            setIsLoading(true);
            try {
                await onResend();
                Alert.alert('OTP Resent', 'A new OTP has been sent to your mobile number.');
            } catch (error) {
                Alert.alert('Error', 'Failed to resend OTP. Please try again.');
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleClose = () => {
        setOtp(['', '', '', '', '', '']);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={handleClose}
        >
            <View style={styles.overlay}>
                <Animated.View style={[styles.modalContainer, { transform: [{ scale: scaleAnim }] }]}>
                    {/* Close Button */}
                    <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
                        <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>

                    {/* Title */}
                    <Text style={styles.title}>Verify OTP</Text>
                    <Text style={styles.subtitle}>
                        Enter the OTP sent to {phoneNumber}
                    </Text>
                    {patientId && (
                        <Text style={styles.patientIdText}>Patient ID: {patientId}</Text>
                    )}

                    {generatedOtp && (
                        <View style={{ marginBottom: 20, backgroundColor: '#FFF3CD', padding: 10, borderRadius: 8, width: '100%' }}>
                            <Text style={{ color: '#856404', textAlign: 'center', fontWeight: 'bold' }}>
                                Use OTP: {generatedOtp}
                            </Text>
                        </View>
                    )}

                    {/* OTP Inputs */}
                    <View style={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={(ref) => (inputs.current[index] = ref)}
                                style={styles.otpInput}
                                keyboardType="number-pad"
                                maxLength={1}
                                value={digit}
                                onChangeText={(text) => handleChangeText(text, index)}
                                onKeyPress={(e) => handleKeyPress(e, index)}
                            />
                        ))}
                    </View>

                    {/* Verify Button */}
                    <TouchableOpacity
                        style={[styles.verifyButton, isLoading && styles.disabledButton]}
                        onPress={handleVerify}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color={colors.white} />
                        ) : (
                            <Text style={styles.verifyButtonText}>Verify OTP</Text>
                        )}
                    </TouchableOpacity>

                    {/* Resend Link */}
                    <TouchableOpacity style={styles.linkButton} onPress={handleResend}>
                        <Text style={styles.resendText}>Resend OTP</Text>
                    </TouchableOpacity>

                    {/* Change Details Link */}
                    <TouchableOpacity style={styles.linkButton} onPress={handleClose}>
                        <Text style={styles.changeDetailsText}>Change Details</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: colors.white,
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    closeButton: {
        position: 'absolute',
        top: 16,
        right: 16,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    closeButtonText: {
        fontSize: 20,
        color: '#666',
        fontWeight: 'bold',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.primary,
        textAlign: 'center',
        marginBottom: 8,
        marginTop: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#4A5568',
        textAlign: 'center',
        marginBottom: 20,
    },
    patientIdText: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 20,
        marginTop: -10,
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    otpInput: {
        width: 45,
        height: 50,
        backgroundColor: '#F0F0F0',
        borderRadius: 8,
        textAlign: 'center',
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    verifyButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 16,
    },
    disabledButton: {
        opacity: 0.7,
    },
    verifyButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
    linkButton: {
        alignItems: 'center',
        marginBottom: 12,
    },
    resendText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
    },
    changeDetailsText: {
        color: '#4A5568',
        fontSize: 14,
        fontWeight: '500',
    },
});
