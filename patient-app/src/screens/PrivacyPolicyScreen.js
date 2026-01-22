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
                    <Text style={styles.lastUpdated}>Last Updated: December 20, 2025</Text>

                    <Text style={styles.intro}>
                        At Navabharatha Clinic, we provide a secure platform for doctors and clinics. This Privacy Policy explains how we collect, use, and safeguard your health data.
                    </Text>

                    <Text style={styles.sectionTitle}>1. Information We Collect</Text>

                    <Text style={styles.subsectionTitle}>1.1 Personal Information</Text>
                    <Text style={styles.paragraph}>
                        When you register and use our service, we collect:{'\n\n'}
                        • Full name{'\n'}
                        • Phone number{'\n'}
                        • Email address{'\n'}
                        • Age and gender{'\n'}
                        • Profile picture (optional)
                    </Text>

                    <Text style={styles.subsectionTitle}>1.2 Health Information</Text>
                    <Text style={styles.paragraph}>
                        • Appointment history{'\n'}
                        • Token booking records{'\n'}
                        • Doctor visit information
                    </Text>

                    <Text style={styles.subsectionTitle}>1.3 Technical Information</Text>
                    <Text style={styles.paragraph}>
                        • Device information{'\n'}
                        • IP address{'\n'}
                        • App usage data{'\n'}
                        • Location data (with your permission)
                    </Text>

                    <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
                    <Text style={styles.paragraph}>
                        We use your information to:{'\n\n'}
                        • Facilitate appointment bookings{'\n'}
                        • Send booking confirmations and reminders{'\n'}
                        • Improve our services{'\n'}
                        • Communicate important updates{'\n'}
                        • Provide customer support{'\n'}
                        • Ensure platform security
                    </Text>

                    <Text style={styles.sectionTitle}>3. Information Sharing</Text>
                    <Text style={styles.paragraph}>
                        We share your information only with:{'\n\n'}
                        • Healthcare providers you book appointments with{'\n'}
                        • Service providers who assist in operating our platform{'\n'}
                        • Legal authorities when required by law
                    </Text>
                    <Text style={styles.highlight}>
                        We never sell your personal information to third parties.
                    </Text>

                    <Text style={styles.sectionTitle}>4. Data Security</Text>
                    <Text style={styles.paragraph}>
                        We implement industry-standard security measures to protect your data:{'\n\n'}
                        • Encrypted data transmission{'\n'}
                        • Secure server infrastructure{'\n'}
                        • Regular security audits{'\n'}
                        • Access controls and authentication
                    </Text>

                    <Text style={styles.sectionTitle}>5. Your Rights</Text>
                    <Text style={styles.paragraph}>
                        You have the right to:{'\n\n'}
                        • Access your personal data{'\n'}
                        • Correct inaccurate information{'\n'}
                        • Request deletion of your data{'\n'}
                        • Opt-out of promotional communications{'\n'}
                        • Export your data
                    </Text>

                    <Text style={styles.sectionTitle}>6. Data Retention</Text>
                    <Text style={styles.paragraph}>
                        We retain your personal information for as long as your account is active or as needed to provide services. You may request deletion of your account at any time.
                    </Text>

                    <Text style={styles.sectionTitle}>7. Children's Privacy</Text>
                    <Text style={styles.paragraph}>
                        Our service is not intended for children under 13. We do not knowingly collect personal information from children. Parents/guardians can book appointments on behalf of minors.
                    </Text>

                    <Text style={styles.sectionTitle}>8. Changes to Privacy Policy</Text>
                    <Text style={styles.paragraph}>
                        We may update this Privacy Policy periodically. We will notify you of any material changes through the app or via email.
                    </Text>

                    <Text style={styles.sectionTitle}>9. Contact Us</Text>
                    <Text style={styles.paragraph}>
                        For privacy-related questions or concerns:{'\n\n'}
                        Email: support@navabharath.com{'\n'}
                        Phone: +91-7996078472
                    </Text>

                    <View style={styles.footer}>
                        <Ionicons name="lock-closed" size={24} color={colors.primary} />
                        <Text style={styles.footerText}>
                            Your privacy and data security are our top priorities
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
