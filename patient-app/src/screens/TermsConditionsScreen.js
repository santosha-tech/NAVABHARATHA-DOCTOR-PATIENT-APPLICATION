import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TermsConditionsScreen({ navigation }) {
    const insets = useSafeAreaInsets();

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 15 }]}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={colors.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Terms & Conditions</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.card}>
                    <Text style={styles.lastUpdated}>Last Updated: December 20, 2025</Text>

                    <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
                    <Text style={styles.paragraph}>
                        By accessing and using Navabharatha Clinic application, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these terms, please do not use our services.
                    </Text>

                    <Text style={styles.sectionTitle}>2. Use of Service</Text>
                    <Text style={styles.paragraph}>
                        Navabharatha Clinic provides a digital appointment booking system for medical appointments. You agree to use this service only for lawful purposes and in accordance with these Terms & Conditions.
                    </Text>

                    <Text style={styles.subsectionTitle}>2.1 User Responsibilities</Text>
                    <Text style={styles.paragraph}>
                        • Provide accurate and complete information during registration{'\n'}
                        • Maintain the confidentiality of your account credentials{'\n'}
                        • Notify us immediately of any unauthorized use of your account{'\n'}
                        • Arrive on time for your scheduled appointments
                    </Text>

                    <Text style={styles.sectionTitle}>3. Booking and Cancellation</Text>
                    <Text style={styles.paragraph}>
                        • Token bookings are subject to availability{'\n'}
                        • You may cancel your booking through the app{'\n'}
                        • Late cancellations may affect future booking privileges{'\n'}
                        • The clinic reserves the right to cancel appointments due to unforeseen circumstances
                    </Text>

                    <Text style={styles.sectionTitle}>4. Privacy and Data Protection</Text>
                    <Text style={styles.paragraph}>
                        Your privacy is important to us. We collect and use your personal information in accordance with our Privacy Policy. By using our service, you consent to the collection and use of your information as described.
                    </Text>

                    <Text style={styles.sectionTitle}>5. Medical Disclaimer</Text>
                    <Text style={styles.paragraph}>
                        Navabharatha Clinic is a booking platform only. We do not provide medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions regarding a medical condition.
                    </Text>

                    <Text style={styles.sectionTitle}>6. Limitation of Liability</Text>
                    <Text style={styles.paragraph}>
                        Navabharatha Clinic shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use or inability to use the service.
                    </Text>

                    <Text style={styles.sectionTitle}>7. Modifications to Terms</Text>
                    <Text style={styles.paragraph}>
                        We reserve the right to modify these terms at any time. We will notify users of any material changes. Your continued use of the service after such modifications constitutes acceptance of the updated terms.
                    </Text>

                    <Text style={styles.sectionTitle}>8. Contact Information</Text>
                    <Text style={styles.paragraph}>
                        For questions about these Terms & Conditions, please contact us at:{'\n\n'}
                        Email: support@navabharath.com{'\n'}
                        Phone: +91-7996078472
                    </Text>

                    <View style={styles.footer}>
                        <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
                        <Text style={styles.footerText}>
                            By using Navabharatha Clinic, you agree to these terms and conditions
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F6FA',
    },
    header: {
        backgroundColor: colors.primary,
        paddingHorizontal: 20,
        paddingBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.white,
    },
    scrollContent: {
        padding: 20,
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    lastUpdated: {
        fontSize: 12,
        color: colors.textSecondary,
        fontStyle: 'italic',
        marginBottom: 20,
        textAlign: 'center',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textMain,
        marginTop: 20,
        marginBottom: 10,
    },
    subsectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginTop: 15,
        marginBottom: 8,
    },
    paragraph: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 22,
        marginBottom: 15,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF5F0',
        padding: 15,
        borderRadius: 10,
        marginTop: 20,
    },
    footerText: {
        fontSize: 13,
        color: colors.textMain,
        marginLeft: 10,
        flex: 1,
        lineHeight: 18,
    },
});
