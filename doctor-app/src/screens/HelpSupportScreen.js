import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Linking, Platform, StatusBar, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HelpSupportScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const contactInfo = {
        phone: '+91-7996078472',
        email: 'support@tokensboy.com'
    };

    const handleCall = () => {
        Linking.openURL(`tel:${contactInfo.phone}`);
    };

    const handleEmail = () => {
        Linking.openURL(`mailto:${contactInfo.email}`);
    };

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
                <Text style={styles.headerTitle}>Help & Support</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Welcome Card */}
                <View style={styles.welcomeCard}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="help-circle" size={40} color={colors.primary} />
                    </View>
                    <Text style={styles.welcomeTitle}>How can we help you?</Text>
                    <Text style={styles.welcomeText}>
                        Our support team is here to assist you with any questions or concerns regarding your clinic management.
                    </Text>
                </View>

                {/* Contact Methods */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Contact Us</Text>

                    {/* Phone Support */}
                    <TouchableOpacity
                        style={styles.contactItem}
                        onPress={handleCall}
                        activeOpacity={0.7}
                    >
                        <View style={styles.contactLeft}>
                            <View style={[styles.contactIconContainer, { backgroundColor: '#FFF5F0' }]}>
                                <Ionicons name="call" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.contactDetails}>
                                <Text style={styles.contactLabel}>Phone Support</Text>
                                <Text style={styles.contactValue}>{contactInfo.phone}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#BDC3C7" />
                    </TouchableOpacity>

                    {/* Email Support */}
                    <TouchableOpacity
                        style={styles.contactItem}
                        onPress={handleEmail}
                        activeOpacity={0.7}
                    >
                        <View style={styles.contactLeft}>
                            <View style={[styles.contactIconContainer, { backgroundColor: '#E6F7FF' }]}>
                                <Ionicons name="mail" size={24} color="#1890FF" />
                            </View>
                            <View style={styles.contactDetails}>
                                <Text style={styles.contactLabel}>Email Support</Text>
                                <Text style={styles.contactValue}>{contactInfo.email}</Text>
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#BDC3C7" />
                    </TouchableOpacity>
                </View>

                {/* FAQ Section */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Common Questions</Text>

                    <View style={styles.faqItem}>
                        <Ionicons name="help-circle-outline" size={20} color={colors.primary} />
                        <Text style={styles.faqText}>How do I generate slots?</Text>
                    </View>

                    <View style={styles.faqItem}>
                        <Ionicons name="help-circle-outline" size={20} color={colors.primary} />
                        <Text style={styles.faqText}>How do I block a patient?</Text>
                    </View>

                    <View style={styles.faqItem}>
                        <Ionicons name="help-circle-outline" size={20} color={colors.primary} />
                        <Text style={styles.faqText}>How do I update clinic timings?</Text>
                    </View>

                    <View style={styles.faqItem}>
                        <Ionicons name="help-circle-outline" size={20} color={colors.primary} />
                        <Text style={styles.faqText}>Where can I see weekly reports?</Text>
                    </View>
                </View>

                {/* Support Hours */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Support Hours</Text>
                    <View style={styles.hoursContainer}>
                        <View style={styles.hoursRow}>
                            <Text style={styles.hoursLabel}>Monday - Friday</Text>
                            <Text style={styles.hoursValue}>9:00 AM - 6:00 PM</Text>
                        </View>
                        <View style={styles.hoursRow}>
                            <Text style={styles.hoursLabel}>Saturday</Text>
                            <Text style={styles.hoursValue}>9:00 AM - 2:00 PM</Text>
                        </View>
                        <View style={styles.hoursRow}>
                            <Text style={styles.hoursLabel}>Sunday</Text>
                            <Text style={styles.hoursValue}>Closed</Text>
                        </View>
                    </View>
                </View>

                <View style={{ height: 20 }} />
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
    welcomeCard: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 30,
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FFF5F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    welcomeTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 10,
    },
    welcomeText: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 20,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 15,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 15,
        paddingHorizontal: 15,
        backgroundColor: '#F7FAFC',
        borderRadius: 12,
        marginBottom: 12,
    },
    contactLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    contactIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    contactDetails: {
        flex: 1,
    },
    contactLabel: {
        fontSize: 12,
        color: colors.textSecondary,
        marginBottom: 4,
    },
    contactValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
    },
    faqItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    faqText: {
        fontSize: 14,
        color: colors.textMain,
        marginLeft: 12,
        flex: 1,
    },
    hoursContainer: {
        backgroundColor: '#F7FAFC',
        borderRadius: 12,
        padding: 15,
    },
    hoursRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    hoursLabel: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    hoursValue: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
    },
});
