import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, Image, Alert } from 'react-native';
import ScreenWrapper from '../components/ScreenWrapper';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ArrowButton from '../components/ArrowButton';
import { testConnection } from "../api";
import { colors } from '../utils/colors';


const { width } = Dimensions.get('window');

const WelcomeScreen = ({ navigation }) => {
    useEffect(() => {
        testConnection()
            .then((res) => {

            })
            .catch((err) => {

                Alert.alert("Server Error", err.message);
            });
    }, []);

    return (

        <ScreenWrapper>
            <Header />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.mainContent}>

                    {/* Main Logo Card */}
                    <View style={styles.cardContainer}>
                        <View style={styles.card}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={styles.cardImage}
                                resizeMode="contain"
                            />
                            <Text style={styles.logoSubtitle}>Sustainable Organization for Consistency</Text>
                        </View>
                    </View>

                    {/* Highlight Pill */}
                    <View style={styles.pillContainer}>
                        <Text style={styles.pillIcon}>🏥</Text>
                        <Text style={styles.pillText}>Professional Clinic Management</Text>
                    </View>

                    {/* Welcome Text */}
                    <Text style={styles.heading}>Welcome to Navabharatha Clinic</Text>

                    {/* Description */}
                    <Text style={styles.description}>
                        Streamlined appointment management for modern healthcare professionals. Secure, efficient, and reliable.
                    </Text>

                    {/* Action Button */}
                    <View style={styles.buttonContainer}>
                        <ArrowButton onPress={() => navigation.navigate('Login')} />
                    </View>

                </View>
            </ScrollView>
            <Footer />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        flexGrow: 1,
        backgroundColor: colors.background,
    },
    mainContent: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 60,
        paddingBottom: 40,
    },
    cardContainer: {
        marginBottom: 40,
        shadowColor: colors.primary, // Teal shadow
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
    },
    card: {
        width: Math.min(width * 0.65, 300),
        aspectRatio: 0.95,
        backgroundColor: colors.cardBackground,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: colors.border, // Gold border
        paddingVertical: 30,
    },
    cardImage: {
        width: 120,
        height: 120,
        marginBottom: 15,
    },
    logoSubtitle: {
        fontSize: 12,
        color: colors.primary, // Deep Teal
        marginTop: 8,
        fontWeight: '700',
        textAlign: 'center',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    pillContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.popup, // Cream/Warm background
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 30,
        marginBottom: 30,
        borderWidth: 1,
        borderColor: colors.secondary, // Gold border
    },
    pillIcon: {
        marginRight: 8,
        fontSize: 16,
    },
    pillText: {
        color: colors.textMain, // Deep Teal Text
        fontWeight: '600',
        fontSize: 14,
    },
    heading: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain, // Deep Teal
        marginBottom: 20,
        textAlign: 'center',
    },
    description: {
        fontSize: 16,
        color: colors.textBody, // Dark Charcoal
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 40,
        maxWidth: '90%',
    },
    buttonContainer: {
        width: '100%',
        alignItems: 'flex-end', // Align to right
        paddingRight: 20,
    },
});

export default WelcomeScreen;
