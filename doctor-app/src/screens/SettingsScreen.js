import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Switch, Image, Animated, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import ScreenWrapper from '../components/ScreenWrapper';
import BottomNav from '../components/BottomNav';
import AppHeader from '../components/AppHeader';
import SwipeNavigator from '../components/SwipeNavigator';
import { useClinic } from '../contexts/ClinicContext';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import { colors } from '../utils/colors';

const SettingsScreen = ({ navigation, route }) => {
    // Get clinic info from global context (persists across navigation)
    const { clinicInfo, updateClinicInfo, profilePhoto, setProfilePhoto } = useClinic();
    const { doctor, updateProfile, logout } = useDoctorAuth();

    // Local editing state (only used while editing)
    const [editableClinicName, setEditableClinicName] = useState(clinicInfo.clinicName);
    const [editableClinicAddress, setEditableClinicAddress] = useState(clinicInfo.clinicAddress);
    const [editableSpecialization, setEditableSpecialization] = useState(clinicInfo.specialization);
    const [isEditing, setIsEditing] = useState(false);

    // Sync local editable state with context when context changes (e.g., on initial load)
    useEffect(() => {
        setEditableClinicName(clinicInfo.clinicName);
        setEditableClinicAddress(clinicInfo.clinicAddress);
        setEditableSpecialization(clinicInfo.specialization);
    }, [clinicInfo.clinicName, clinicInfo.clinicAddress, clinicInfo.specialization]);

    // Using doctor object from context directly
    // const [notifications, setNotifications] = useState({ ... });

    const toggleNotification = (key) => {
        // Optimistic update handled by updateProfile refetch usually, 
        // but for smooth UI we rely on the prop value flipping after refreshProfile
        const currentVal = doctor[key] ?? true;
        updateProfile({ [key]: !currentVal });
    };

    const handleEditToggle = () => {
        if (isEditing) {
            // Save mode - update global context (this persists the changes)
            updateClinicInfo({
                clinicName: editableClinicName,
                clinicAddress: editableClinicAddress,
                specialization: editableSpecialization,
            });


        }
        setIsEditing(!isEditing);
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Required', 'Please allow access to your photo library to upload a profile photo.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            base64: true, // Ensure base64 is requested
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const uri = result.assets[0].uri;
            const base64 = `data:image/jpeg;base64,${result.assets[0].base64}`;
            setProfilePhoto(base64); // Send base64 to context (which sends to API)
        }
    };


    // Flip Card Animation State
    const [flippedCards, setFlippedCards] = useState({
        dailyReport: false,
        weeklyTrends: false,
        peakHours: false,
        waitTimes: false,
    });

    const flipAnimations = {
        dailyReport: useRef(new Animated.Value(0)).current,
        weeklyTrends: useRef(new Animated.Value(0)).current,
        peakHours: useRef(new Animated.Value(0)).current,
        waitTimes: useRef(new Animated.Value(0)).current,
    };

    const flipCard = (cardKey) => {
        const isFlipped = flippedCards[cardKey];
        const toValue = isFlipped ? 0 : 180;

        Animated.spring(flipAnimations[cardKey], {
            toValue,
            friction: 8,
            tension: 10,
            useNativeDriver: true,
        }).start();

        setFlippedCards(prev => ({ ...prev, [cardKey]: !isFlipped }));
    };

    return (
        <ScreenWrapper>
            <SwipeNavigator currentScreen="Settings" navigation={navigation}>
                <View style={{ flex: 1 }}>
                    <AppHeader />

                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        <View style={styles.mainContent}>
                            <Text style={styles.screenTitle}>Profile & Settings</Text>
                            <Text style={styles.screenSubtitle}>Manage your account and preferences</Text>

                            {/* Clinic Information */}
                            <View style={styles.clinicCardContainer}>
                                <View style={styles.clinicHeader}>
                                    <View style={styles.clinicTitleRow}>
                                        <TouchableOpacity onPress={pickImage} style={styles.clinicIconContainer}>
                                            {profilePhoto ? (
                                                <Image source={{ uri: profilePhoto }} style={styles.profileImage} />
                                            ) : (
                                                <Feather name="camera" size={24} color="#FFFFFF" />
                                            )}
                                        </TouchableOpacity>
                                        <Text style={styles.clinicTitle}>Clinic Information</Text>
                                    </View>
                                    <TouchableOpacity
                                        style={styles.editButton}
                                        onPress={handleEditToggle}
                                    >
                                        <Feather name={isEditing ? "save" : "edit-2"} size={18} color="#FFFFFF" />
                                        <Text style={styles.editButtonText}>
                                            {isEditing ? 'Save' : 'Edit'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.clinicBody}>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Clinic Name</Text>
                                        <View style={[styles.inputContainer, isEditing && styles.inputContainerActive]}>
                                            <Feather name="home" size={20} color={isEditing ? colors.secondary : colors.textMuted} style={styles.inputIcon} />
                                            <TextInput
                                                style={[styles.input, !isEditing && styles.inputDisabled]}
                                                value={editableClinicName}
                                                onChangeText={setEditableClinicName}
                                                editable={isEditing}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Clinic Address</Text>
                                        <View style={[styles.inputContainer, isEditing && styles.inputContainerActive]}>
                                            <Feather name="map-pin" size={20} color={isEditing ? colors.secondary : colors.textMuted} style={styles.inputIcon} />
                                            <TextInput
                                                style={[styles.input, !isEditing && styles.inputDisabled]}
                                                value={editableClinicAddress}
                                                onChangeText={setEditableClinicAddress}
                                                editable={isEditing}
                                                multiline
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Specialization</Text>
                                        <View style={[styles.inputContainer, isEditing && styles.inputContainerActive]}>
                                            <Feather name="award" size={20} color={isEditing ? colors.secondary : colors.textMuted} style={styles.inputIcon} />
                                            <TextInput
                                                style={[styles.input, !isEditing && styles.inputDisabled]}
                                                value={editableSpecialization}
                                                onChangeText={setEditableSpecialization}
                                                editable={isEditing}
                                            />
                                        </View>
                                    </View>
                                </View>
                            </View>

                            {/* Notification Settings */}
                            <View style={styles.sectionContainer}>
                                <Text style={styles.sectionTitle}>Notification Settings</Text>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => toggleNotification('newBookings')}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>New Bookings</Text>
                                        <Text style={styles.settingDescription}>Get notified for new appointments</Text>
                                    </View>
                                    <Switch
                                        trackColor={{ false: colors.inputBorder, true: colors.secondary }}
                                        thumbColor={"#FFFFFF"}
                                        ios_backgroundColor={colors.inputBorder}
                                        onValueChange={() => toggleNotification('newBookings')}
                                        value={doctor?.newBookings ?? true}
                                    />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => toggleNotification('patientArrivals')}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Patient Arrivals</Text>
                                        <Text style={styles.settingDescription}>Alert when patients check in</Text>
                                    </View>
                                    <Switch
                                        trackColor={{ false: colors.inputBorder, true: colors.secondary }}
                                        thumbColor={"#FFFFFF"}
                                        ios_backgroundColor="#E2E8F0"
                                        onValueChange={() => toggleNotification('patientArrivals')}
                                        value={doctor?.patientArrivals ?? true}
                                    />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => toggleNotification('waitTimeAlerts')}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Wait Time Alerts</Text>
                                        <Text style={styles.settingDescription}>Notify when wait time is high</Text>
                                    </View>
                                    <Switch
                                        trackColor={{ false: colors.inputBorder, true: colors.secondary }}
                                        thumbColor={"#FFFFFF"}
                                        ios_backgroundColor="#E2E8F0"
                                        onValueChange={() => toggleNotification('waitTimeAlerts')}
                                        value={doctor?.waitTimeAlerts ?? true}
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Reception Mode */}
                            <View style={styles.sectionContainer}>
                                <Text style={styles.sectionTitle}>Reception Mode</Text>
                                <Text style={styles.sectionDescription}>
                                    Enable QR scanner for patient check-in at reception
                                </Text>
                                <TouchableOpacity style={styles.primaryButton}>
                                    <Text style={styles.buttonIcon}>📷</Text>
                                    <Text style={styles.buttonText}>Launch QR Scanner</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Reports & Analytics */}
                            <View style={styles.sectionContainer}>
                                <Text style={styles.sectionTitle}>Reports & Analytics</Text>
                                <View style={styles.gridContainer}>
                                    {/* Daily Report Card */}
                                    <TouchableOpacity
                                        style={styles.flipCardContainer}
                                        onPress={() => flipCard('dailyReport')}
                                        activeOpacity={1}
                                    >
                                        <Animated.View style={[
                                            styles.flipCard,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.dailyReport.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['0deg', '180deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <View style={styles.cardFront}>
                                                <Text style={styles.gridIcon}>📊</Text>
                                                <Text style={styles.gridLabel}>Daily Report</Text>
                                            </View>
                                        </Animated.View>
                                        <Animated.View style={[
                                            styles.flipCard,
                                            styles.cardBack,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.dailyReport.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['180deg', '360deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <Text style={styles.comingSoonText}>Coming Soon</Text>
                                            <Text style={styles.clickToGoBack}>Click to go back</Text>
                                        </Animated.View>
                                    </TouchableOpacity>

                                    {/* Weekly Trends Card */}
                                    <TouchableOpacity
                                        style={styles.flipCardContainer}
                                        onPress={() => flipCard('weeklyTrends')}
                                        activeOpacity={1}
                                    >
                                        <Animated.View style={[
                                            styles.flipCard,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.weeklyTrends.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['0deg', '180deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <View style={styles.cardFront}>
                                                <Text style={styles.gridIcon}>📈</Text>
                                                <Text style={styles.gridLabel}>Weekly Trends</Text>
                                            </View>
                                        </Animated.View>
                                        <Animated.View style={[
                                            styles.flipCard,
                                            styles.cardBack,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.weeklyTrends.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['180deg', '360deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <Text style={styles.comingSoonText}>Coming Soon</Text>
                                            <Text style={styles.clickToGoBack}>Click to go back</Text>
                                        </Animated.View>
                                    </TouchableOpacity>

                                    {/* Peak Hours Card */}
                                    <TouchableOpacity
                                        style={styles.flipCardContainer}
                                        onPress={() => flipCard('peakHours')}
                                        activeOpacity={1}
                                    >
                                        <Animated.View style={[
                                            styles.flipCard,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.peakHours.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['0deg', '180deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <View style={styles.cardFront}>
                                                <Text style={styles.gridIcon}>⚡</Text>
                                                <Text style={styles.gridLabel}>Peak Hours</Text>
                                            </View>
                                        </Animated.View>
                                        <Animated.View style={[
                                            styles.flipCard,
                                            styles.cardBack,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.peakHours.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['180deg', '360deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <Text style={styles.comingSoonText}>Coming Soon</Text>
                                            <Text style={styles.clickToGoBack}>Click to go back</Text>
                                        </Animated.View>
                                    </TouchableOpacity>

                                    {/* Wait Times Card */}
                                    <TouchableOpacity
                                        style={styles.flipCardContainer}
                                        onPress={() => flipCard('waitTimes')}
                                        activeOpacity={1}
                                    >
                                        <Animated.View style={[
                                            styles.flipCard,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.waitTimes.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['0deg', '180deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <View style={styles.cardFront}>
                                                <Text style={styles.gridIcon}>🕒</Text>
                                                <Text style={styles.gridLabel}>Wait Times</Text>
                                            </View>
                                        </Animated.View>
                                        <Animated.View style={[
                                            styles.flipCard,
                                            styles.cardBack,
                                            {
                                                transform: [{
                                                    rotateY: flipAnimations.waitTimes.interpolate({
                                                        inputRange: [0, 180],
                                                        outputRange: ['180deg', '360deg']
                                                    })
                                                }]
                                            }
                                        ]}>
                                            <Text style={styles.comingSoonText}>Coming Soon</Text>
                                            <Text style={styles.clickToGoBack}>Click to go back</Text>
                                        </Animated.View>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* More Info Section */}
                            <View style={styles.sectionContainer}>
                                <Text style={styles.sectionTitle}>More</Text>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => navigation.navigate('HelpSupport')}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Help & Support</Text>
                                        <Text style={styles.settingDescription}>Contact support and FAQs</Text>
                                    </View>
                                    <Feather name="chevron-right" size={20} color="#CBD5E0" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => navigation.navigate('TermsConditions')}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Terms & Conditions</Text>
                                        <Text style={styles.settingDescription}>Read our terms of service</Text>
                                    </View>
                                    <Feather name="chevron-right" size={20} color="#CBD5E0" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => navigation.navigate('PrivacyPolicy')}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>Privacy Policy</Text>
                                        <Text style={styles.settingDescription}>How we handle your data</Text>
                                    </View>
                                    <Feather name="chevron-right" size={20} color="#CBD5E0" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.settingRow}
                                    onPress={() => navigation.navigate('AboutApp')}
                                >
                                    <View style={styles.settingInfo}>
                                        <Text style={styles.settingLabel}>About Navabharatha Clinic</Text>
                                        <Text style={styles.settingDescription}>App version and info</Text>
                                    </View>
                                    <Feather name="chevron-right" size={20} color="#CBD5E0" />
                                </TouchableOpacity>
                            </View>

                            {/* Logout Button */}
                            <View style={styles.logoutContainer}>
                                <TouchableOpacity
                                    style={styles.logoutButton}
                                    onPress={() => logout()}
                                >
                                    <Feather name="log-out" size={20} color={colors.error} />
                                    <Text style={styles.logoutText}>Logout</Text>
                                </TouchableOpacity>
                            </View>

                        </View>
                    </ScrollView>
                </View>
            </SwipeNavigator>

            <BottomNav activeTab="Settings" navigation={navigation} />
        </ScreenWrapper>
    );
};



const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: colors.background, // Cream
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoImage: {
        width: 50,
        height: 50,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statusBadge: {
        backgroundColor: colors.success + '20', // Light green
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textMain,
    },
    profileIcon: {
        width: 36,
        height: 36,
        backgroundColor: colors.primary,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileIconText: {
        fontSize: 18,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 80,
        backgroundColor: colors.lightPrimary, // Light Teal (Page Background)
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    screenTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 8,
    },
    screenSubtitle: {
        fontSize: 16,
        color: colors.textBody,
        marginBottom: 24,
    },
    clinicCardContainer: {
        backgroundColor: colors.cardBackground,
        borderRadius: 24,
        marginBottom: 24,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 6,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
    },
    clinicHeader: {
        backgroundColor: colors.primary, // Deep Teal
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    clinicTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
        paddingRight: 8,
    },
    clinicIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    profileImage: {
        width: '100%',
        height: '100%',
        borderRadius: 25,
    },
    clinicTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textWhite,
        flexShrink: 1,
    },
    clinicBody: {
        padding: 20,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
        flexShrink: 0,
    },
    editButtonText: {
        color: colors.textWhite,
        fontSize: 14,
        fontWeight: '600',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        color: colors.textMuted,
        marginBottom: 8,
        fontWeight: '500',
        marginLeft: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: 16,
        paddingHorizontal: 16,
        backgroundColor: colors.inputBackground,
        height: 56,
    },
    inputContainerActive: {
        borderColor: colors.secondary, // Gold when active
        backgroundColor: colors.secondary + '10',
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: colors.textMain,
        height: '100%',
        textAlignVertical: 'center',
    },
    inputDisabled: {
        color: colors.textMuted,
    },
    sectionContainer: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 12,
        marginLeft: 4,
    },
    sectionDescription: {
        fontSize: 14,
        color: colors.textBody,
        marginBottom: 16,
        marginLeft: 4,
        lineHeight: 20,
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingVertical: 8,
        backgroundColor: colors.cardBackground,
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    settingInfo: {
        flex: 1,
        marginRight: 16,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.textMain,
        marginBottom: 4,
    },
    settingDescription: {
        fontSize: 13,
        color: colors.textMuted,
    },
    primaryButton: {
        backgroundColor: colors.primary, // Teal
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonIcon: {
        fontSize: 20,
        color: colors.textWhite,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textWhite,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    flipCardContainer: {
        width: '48%',
        height: 100,
        marginBottom: 12,
    },
    flipCard: {
        width: '100%',
        height: '100%',
        backgroundColor: colors.cardBackground,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backfaceVisibility: 'hidden',
        position: 'absolute',
        top: 0,
        left: 0,
        padding: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardFront: {
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
    },
    cardBack: {
        backgroundColor: colors.cardBackground,
        borderWidth: 1,
        borderColor: colors.secondary,
    },
    comingSoonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.secondary,
        marginBottom: 8,
        textAlign: 'center',
    },
    clickToGoBack: {
        fontSize: 12,
        color: colors.textMuted,
        textAlign: 'center',
    },
    gridIcon: {
        fontSize: 24,
        marginBottom: 8,
        color: colors.primary,
    },
    gridLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textMain,
        textAlign: 'center',
    },
    logoutContainer: {
        marginTop: 8,
        marginBottom: 20,
    },
    logoutButton: {
        backgroundColor: colors.cardBackground,
        borderWidth: 2,
        borderColor: colors.error, // Red for logout
        borderRadius: 12,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    logoutText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.error,
    },
});

export default SettingsScreen;
