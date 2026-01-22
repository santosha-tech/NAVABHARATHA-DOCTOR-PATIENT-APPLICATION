import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PrivacyPolicyScreen({ navigation }) {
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
                <Text style={styles.headerTitle}>Privacy Policy</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.card}>
                    <Text style={styles.lastUpdated}>Last Updated: December 23, 2025</Text>

                    <Text style={styles.intro}>
                        At Navabharatha Clinic, we provide a secure platform for doctors and clinics. This Privacy Policy explains how we collect, use, and safeguard your professional and clinic data.
                    </Text>

                    <Text style={styles.sectionTitle}>1. Information We Collect</Text>

                    <Text style={styles.subsectionTitle}>1.1 Clinic Information</Text>
                    <Text style={styles.paragraph}>
                        When you register your clinic, we collect:{'\n\n'}
                        • Clinic name and address{'\n'}
                        • Doctor's professional details{'\n'}
                        • Contact information (Phone, Email){'\n'}
                        • Consultation hours and settings
                    </Text>

                    <Text style={styles.subsectionTitle}>1.2 Patient Data</Text>
                    <Text style={styles.paragraph}>
                        • Patient appointments and tokens{'\n'}
                        • Patient contact details for notifications{'\n'}
                        • Visit history (as managed by you)
                    </Text>

                    <Text style={styles.subsectionTitle}>1.3 System Usage</Text>
                    <Text style={styles.paragraph}>
                        • Log data{'\n'}
                        • Device information{'\n'}
                        • Usage analytics
                    </Text>

                    <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
                    <Text style={styles.paragraph}>
                        We use your information to:{'\n\n'}
                        • Operate the Navabharatha Clinic Doctor platform{'\n'}
                        • Enable patient bookings{'\n'}
                        • Generate practice reports{'\n'}
                        • Improve platform performance{'\n'}
                        • Provide technical support
                    </Text>

                    <Text style={styles.sectionTitle}>3. Information Sharing</Text>
                    <Text style={styles.paragraph}>
                        We do not sell your data. We share data only:{'\n\n'}
                        • With patients (your public clinic info and booking slots){'\n'}
                        • With service providers (e.g., SMS gateways){'\n'}
                        • When required by law
                    </Text>
                    <Text style={styles.highlight}>
                        Your clinic's private business data remains confidential.
                    </Text>

                    <Text style={styles.sectionTitle}>4. Data Security</Text>
                    <Text style={styles.paragraph}>
                        We implement industry-standard security measures:{'\n\n'}
                        • Encrypted data transmission (SSL/TLS){'\n'}
                        • Secure database storage{'\n'}
                        • Access controls and authentication{'\n'}
                        • Regular backups
                    </Text>

                    <Text style={styles.sectionTitle}>5. Your Rights</Text>
                    <Text style={styles.paragraph}>
                        You have the right to:{'\n\n'}
                        • Access and update your clinic profile{'\n'}
                        • Export your practice data{'\n'}
                        • Request account termination{'\n'}
                        • Contact our Data Protection Officer
                    </Text>

                    <Text style={styles.sectionTitle}>6. Contact Us</Text>
                    <Text style={styles.paragraph}>
                        For privacy-related questions:{'\n\n'}
                        Email: support@navabharath.com{'\n'}
                        Phone: +91-7996078472
                    </Text>

                    <View style={styles.footer}>
                        <Ionicons name="lock-closed" size={24} color={colors.primary} />
                        <Text style={styles.footerText}>
                            Your data security is our top priority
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
        marginBottom: 15,
        textAlign: 'center',
    },
    intro: {
        fontSize: 14,
        color: colors.textMain,
        lineHeight: 22,
        marginBottom: 20,
        backgroundColor: '#F7FAFC',
        padding: 15,
        borderRadius: 10,
        borderLeftWidth: 3,
        borderLeftColor: colors.primary,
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
    highlight: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '600',
        backgroundColor: '#FFF5F0',
        padding: 12,
        borderRadius: 8,
        marginBottom: 15,
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E6F7FF',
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
