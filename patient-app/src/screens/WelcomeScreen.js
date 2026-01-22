import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, SafeAreaView, Platform, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../utils/colors';

const { width } = Dimensions.get('window');

import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WelcomeScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    return (
        <SafeAreaView style={[styles.safeArea, { paddingTop: insets.top }]}>
            <StatusBar style="dark" />
            <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>

                {/* Top Header Logo (Small) */}
                <View style={styles.header}>
                    <View style={styles.headerLogoContainer}>
                        <Image source={require('../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
                    </View>
                </View>

                <View style={styles.content}>
                    {/* Main Center Card */}
                    <View style={styles.logoCard}>
                        <Image source={require('../assets/logo.png')} style={styles.mainLogo} resizeMode="contain" />
                        <Text style={styles.logoSubtitle}>Sustainable Organization for Consistency</Text>
                    </View>

                    {/* Heading */}
                    <Text style={styles.title}>
                        Welcome to <Text style={styles.titleHighlight}>Navabharatha Clinic</Text>
                    </Text>

                    {/* Description */}
                    <Text style={styles.description}>
                        Experience professional, reliable, and consistent healthcare. Book appointments easily and manage your health journey with confidence.
                    </Text>

                    {/* Buttons */}
                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={styles.signUpButton}
                            onPress={() => navigation.navigate('SignUp')}
                        >
                            <Text style={styles.signUpButtonText}>Sign Up</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.loginButton}
                            onPress={() => navigation.navigate('Login')}
                        >
                            <Text style={styles.loginButtonText}>Login</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Tagline */}
                    <Text style={styles.tagline}>Professional Healthcare Management</Text>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>© 2026 Navabharatha Clinic. All rights reserved.</Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'space-between',
        width: '100%',
    },
    header: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: colors.header, // Updated to Header Teal
        alignItems: 'flex-start',
    },
    headerLogoContainer: {
        width: 40,
        height: 40,
        backgroundColor: colors.background, // Cream bg for logo
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    headerLogo: {
        width: 24,
        height: 24,
    },
    content: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 30,
    },
    logoCard: {
        width: 240,
        height: 260, // Slightly taller for subtitle
        backgroundColor: colors.cardBackground,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 5,
        borderWidth: 1,
        borderColor: colors.border, // Gold border
    },
    mainLogo: {
        width: 140,
        height: 140,
        marginBottom: 10,
    },
    logoSubtitle: {
        fontSize: 10,
        color: colors.primary,
        fontWeight: '700',
        textAlign: 'center',
        textTransform: 'uppercase',
        marginTop: 5,
        maxWidth: '80%',
    },
    title: {
        fontSize: 26,
        fontWeight: '700',
        color: colors.textMain,
        textAlign: 'center',
        marginBottom: 16,
    },
    titleHighlight: {
        color: colors.primary, // Teal
    },
    description: {
        fontSize: 16,
        color: colors.textBody,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 40,
        paddingHorizontal: 10,
    },
    buttonContainer: {
        width: '100%',
        paddingHorizontal: 4,
        gap: 16,
        marginBottom: 30,
    },
    signUpButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        width: '100%',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    signUpButtonText: {
        color: colors.buttonText, // Dark Teal on Gold
        fontSize: 16,
        fontWeight: '700',
    },
    loginButton: {
        backgroundColor: 'transparent',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        width: '100%',
        borderWidth: 2,
        borderColor: colors.primary,
    },
    loginButtonText: {
        color: colors.primary,
        fontSize: 16,
        fontWeight: '700',
    },
    tagline: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 10,
        marginBottom: 40,
        fontWeight: '500',
    },
    footer: {
        backgroundColor: colors.footer, // Darker Teal
        paddingVertical: 20,
        paddingHorizontal: 20,
        alignItems: 'center',
        width: '100%',
    },
    footerText: {
        color: colors.textWhite,
        fontSize: 12,
        opacity: 0.9,
    },
});
