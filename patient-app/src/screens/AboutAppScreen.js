import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Platform, StatusBar, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AboutAppScreen({ navigation }) {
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
                <Text style={styles.headerTitle}>About Navabharatha Clinic</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* App Logo & Name */}
                <View style={styles.logoCard}>
                    <View style={styles.logoContainer}>
                        <Image
                            source={require('../assets/logo.png')}
                            style={styles.logo}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={styles.appName}>Navabharatha Clinic</Text>
                    <Text style={styles.tagline}>Smart Healthcare Appointment Management</Text>
                    <Text style={styles.version}>Version 1.0.0</Text>
                </View>

                {/* About Section */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>About the App</Text>
                    <Text style={styles.paragraph}>
                        Navabharatha Clinic is a revolutionary digital token booking system designed to streamline healthcare appointments and eliminate long waiting times at clinics.
                    </Text>
                    <Text style={styles.paragraph}>
                        Our mission is to make healthcare more accessible and efficient by providing patients with a seamless booking experience and real-time queue updates.
                    </Text>
                </View>

                {/* Features */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Key Features</Text>

                    <View style={styles.featureItem}>
                        <View style={styles.featureIcon}>
                            <Ionicons name="calendar" size={24} color={colors.primary} />
                        </View>
                        <View style={styles.featureContent}>
                            <Text style={styles.featureTitle}>Easy Booking</Text>
                            <Text style={styles.featureText}>Book appointments in seconds</Text>
                        </View>
                    </View>

                    <View style={styles.featureItem}>
                        <View style={styles.featureIcon}>
                            <Ionicons name="time" size={24} color={colors.primary} />
                        </View>
                        <View style={styles.featureContent}>
                            <Text style={styles.featureTitle}>Real-time Updates</Text>
                            <Text style={styles.featureText}>Track your queue position live</Text>
                        </View>
                    </View>

                    <View style={styles.featureItem}>
                        <View style={styles.featureIcon}>
                            <Ionicons name="notifications" size={24} color={colors.primary} />
                        </View>
                        <View style={styles.featureContent}>
                            <Text style={styles.featureTitle}>Smart Notifications</Text>
                            <Text style={styles.featureText}>Get timely reminders and alerts</Text>
                        </View>
                    </View>

                    <View style={styles.featureItem}>
                        <View style={styles.featureIcon}>
                            <Ionicons name="people" size={24} color={colors.primary} />
                        </View>
                        <View style={styles.featureContent}>
                            <Text style={styles.featureTitle}>Multiple Profiles</Text>
                            <Text style={styles.featureText}>Book for family members</Text>
                        </View>
                    </View>
                </View>

                {/* Developer Info */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Developed By</Text>
                    <Text style={styles.paragraph}>
                        Navabharath Technologies
                    </Text>
                    <Text style={styles.paragraph}>
                        A team dedicated to creating innovative healthcare solutions that improve patient experience and clinic efficiency.
                    </Text>
                </View>

                {/* Contact */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Get in Touch</Text>
                    <TouchableOpacity
                        style={styles.contactRow}
                        onPress={() => Linking.openURL('https://www.tokensboy.com')}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="globe" size={18} color={colors.primary} />
                        <Text style={[styles.contactText, styles.linkText]}>www.navabharathclinic.com</Text>
                    </TouchableOpacity>
                    <View style={styles.contactRow}>
                        <Ionicons name="mail" size={18} color={colors.primary} />
                        <Text style={styles.contactText}>support@navabharathclinic.com</Text>
                    </View>
                    <View style={styles.contactRow}>
                        <Ionicons name="call" size={18} color={colors.primary} />
                        <Text style={styles.contactText}>+91-7996078472</Text>
                    </View>
                </View>

                {/* Copyright */}
                <View style={styles.copyrightCard}>
                    <Text style={styles.copyright}>
                        © 2025 Navabharatha Clinic. All rights reserved.
                    </Text>
                    <Text style={styles.copyrightSub}>
                        Made with ❤️ for better healthcare
                    </Text>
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
    logoCard: {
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
    logoContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#FFF5F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    logo: {
        width: 80,
        height: 80,
    },
    appName: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 5,
    },
    tagline: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 10,
        textAlign: 'center',
    },
    version: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '600',
        backgroundColor: '#FFF5F0',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 20,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 15,
    },
    paragraph: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 22,
        marginBottom: 10,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    featureIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#FFF5F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    featureContent: {
        flex: 1,
    },
    featureTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 2,
    },
    featureText: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    contactText: {
        fontSize: 14,
        color: colors.textMain,
        marginLeft: 10,
    },
    linkText: {
        color: colors.primary,
        textDecorationLine: 'underline',
    },
    copyrightCard: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    copyright: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 5,
    },
    copyrightSub: {
        fontSize: 12,
        color: colors.primary,
        fontStyle: 'italic',
    },
});
