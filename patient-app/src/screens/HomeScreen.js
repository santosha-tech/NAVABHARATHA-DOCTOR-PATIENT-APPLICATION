import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    Text,
    View,
    SafeAreaView,
    Image,
    TouchableOpacity,
    ScrollView,
    Platform,
    Dimensions,
    StatusBar,
    FlatList
} from 'react-native';
import { colors } from '../utils/colors';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalization } from '../context/LocalizationContext';
import { useUser } from '../context/UserContext';
import BookingTypeModal from '../components/BookingTypeModal';
import { getDoctorsForHome, getQueueStatus } from '../api';

const { width } = Dimensions.get('window');
const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 35 : 0;

export default function HomeScreen({ navigation }) {
    const { t } = useLocalization();
    const { getSavedPatients } = useUser();
    const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);

    // 🔹 All doctors for slider
    const [doctors, setDoctors] = useState([]);
    const [isDoctorLoading, setIsDoctorLoading] = useState(true);

    // 🔹 Queue status data
    const [queueStatus, setQueueStatus] = useState({
        currentToken: null,
        nextAvailableToken: null,
        estimatedWaitTime: 0,
        totalInQueue: 0,
        progressPercentage: 0
    });
    const [isQueueLoading, setIsQueueLoading] = useState(true);

    // Load doctors when screen mounts
    useEffect(() => {
        const loadDoctors = async () => {
            try {
                if (typeof getDoctorsForHome !== 'function') {
                    console.error("CRITICAL: getDoctorsForHome is not a function");
                    return;
                }

                const list = await getDoctorsForHome();
                if (list && list.length > 0) {
                    // Normalize keys (Backend is PascalCase, UI expects camelCase)
                    const normalizedList = list.map((doc, index) => ({
                        ...doc,
                        doctorId: doc.DoctorId || doc.doctorId,
                        uniqueId: `${doc.DoctorId || doc.doctorId}_${index}`, // Unique key for FlatList
                        fullName: doc.FullName || doc.fullName,
                        phoneNumber: doc.PhoneNumber || doc.phoneNumber,
                        email: doc.Email || doc.email,
                        specialization: doc.Specialization || doc.specialization,
                        licenseNumber: doc.LicenseNumber || doc.licenseNumber,
                        clinicName: doc.ClinicName || doc.clinicName,
                        clinicAddress: doc.ClinicAddress || doc.clinicAddress,
                        experienceYears: doc.ExperienceYears || doc.experienceYears,
                        profileImage: doc.ProfilePhotoUrl || doc.ProfileImage || doc.profileImage, // Map profile image from DB column ProfilePhotoUrl
                    }));

                    setDoctors(normalizedList); // show all doctors as cards
                    // Load queue status for first doctor
                    loadQueueStatus(normalizedList[0].doctorId);
                }
            } catch (err) {
                console.error("Error loading doctors:", err);
            } finally {
                setIsDoctorLoading(false);
            }
        };

        loadDoctors();
    }, []);

    // Load queue status for a specific doctor
    const loadQueueStatus = async (doctorId) => {
        try {
            setIsQueueLoading(true);
            if (typeof getQueueStatus !== 'function') {
                console.error("CRITICAL: getQueueStatus is not a function");
                return;
            }
            const status = await getQueueStatus(doctorId);
            setQueueStatus(status);
        } catch (err) {
            console.error("Error loading queue status:", err);
        } finally {
            setIsQueueLoading(false);
        }
    };

    const [selectedDoctor, setSelectedDoctor] = useState(null);

    const handleBookToken = (doctor = null) => {
        setSelectedDoctor(doctor);
        setIsBookingModalVisible(true);
    };

    const handleSelectMyself = () => {
        setIsBookingModalVisible(false);
        // Navigate to BookToken with context
        navigation.navigate('BookToken', {
            bookingFor: 'self',
            doctor: selectedDoctor || doctors[0] // Fallback if handled generically
        });
    };

    const handleSelectSomeoneElse = () => {
        setIsBookingModalVisible(false);
        // Navigate to BookToken (Select Slot first, then details)
        navigation.navigate('BookToken', {
            bookingFor: 'other',
            doctor: selectedDoctor || doctors[0]
        });
    };

    const [activeDoctorIndex, setActiveDoctorIndex] = useState(0);

    // Auto-refresh queue status for the ACTIVE doctor
    useEffect(() => {
        if (doctors.length === 0) return;

        const currentDoctor = doctors[activeDoctorIndex];
        if (!currentDoctor) return;

        // Initial load
        loadQueueStatus(currentDoctor.doctorId);

        // Poll every 10 seconds
        const interval = setInterval(() => {
            loadQueueStatus(currentDoctor.doctorId);
        }, 10000);

        return () => clearInterval(interval);
    }, [activeDoctorIndex, doctors.length]); // ✅ Use doctors.length instead of doctors array

    // Stable reference for viewability config
    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;

    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems && viewableItems.length > 0) {
            // Find the item that is most visible (closest to center?)
            // With threshold 80, usually only one is returned.
            const targetItem = viewableItems[0];
            if (targetItem && targetItem.index !== null && targetItem.index !== activeDoctorIndex) {
                setActiveDoctorIndex(targetItem.index);
            }
        }
    }).current;

    return (
        <View style={styles.container}>
            {/* Orange Header Background */}
            <View style={styles.headerBackground}>
                <SafeAreaView style={styles.headerSafeArea}>
                    <View style={styles.headerContent}>
                        <View>
                            <Text style={styles.greeting}>{t('welcomeBack')}</Text>
                            <Text style={styles.subGreeting}>{t('bookTokenSubtitle')}</Text>
                        </View>
                    </View>
                </SafeAreaView>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                style={styles.scrollView}
            >

                {/* 🔹 Doctor / Clinic Info Cards – horizontal slider */}
                <View style={styles.doctorCarouselContainer}>
                    {isDoctorLoading ? (
                        <View style={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: 'white', fontSize: 16 }}>Loading doctor details...</Text>
                        </View>
                    ) : doctors.length === 0 ? (
                        <View style={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: 'white', fontSize: 16 }}>No doctors available.</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={doctors}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item) => item.uniqueId}
                            onViewableItemsChanged={onViewableItemsChanged}
                            viewabilityConfig={viewabilityConfig}
                            renderItem={({ item: doc }) => (
                                <View style={styles.doctorCardWrapper}>
                                    <TouchableOpacity
                                        style={styles.doctorCard}
                                        activeOpacity={0.9}
                                        onPress={() => {
                                            setIsBookingModalVisible(true);
                                        }}
                                    >
                                        <View style={styles.doctorInfoRow}>
                                            <View style={styles.imageContainer}>
                                                <Image
                                                    source={doc.profileImage ? { uri: doc.profileImage } : require('../assets/logo.png')}
                                                    style={styles.doctorImage}
                                                    resizeMode="cover"
                                                />
                                            </View>
                                            <View style={styles.doctorDetails}>
                                                <Text style={styles.doctorName}>
                                                    {doc.fullName}
                                                </Text>
                                                <Text style={styles.specialty}>
                                                    {doc.specialization}
                                                </Text>

                                                {doc.experienceYears ? (
                                                    <View style={styles.experienceRow}>
                                                        <Ionicons
                                                            name="trending-up"
                                                            size={14}
                                                            color={colors.primary}
                                                        />
                                                        <Text style={styles.experienceText}>
                                                            {doc.experienceYears}+ years experience
                                                        </Text>
                                                    </View>
                                                ) : null}
                                            </View>
                                        </View>

                                        <View style={styles.divider} />

                                        <View style={styles.infoRow}>
                                            <Ionicons
                                                name="location-outline"
                                                size={18}
                                                color={colors.textSecondary}
                                            />
                                            <View style={styles.infoTextContainer}>
                                                <Text style={styles.clinicName}>
                                                    {doc.clinicName}
                                                </Text>
                                                <Text style={styles.infoText}>
                                                    {doc.clinicAddress}
                                                </Text>
                                            </View>
                                        </View>

                                        <TouchableOpacity
                                            style={{
                                                marginTop: 12,
                                                backgroundColor: colors.primary,
                                                paddingVertical: 10,
                                                borderRadius: 8,
                                                alignItems: 'center'
                                            }}
                                            onPress={() => handleBookToken(doc)}
                                        >
                                            <Text style={{ color: colors.buttonText, fontWeight: 'bold' }}>Book Appointment</Text>
                                        </TouchableOpacity>
                                    </TouchableOpacity>
                                </View>
                            )}
                        />
                    )}
                </View>

                {/* Status Cards Row */}
                <View style={styles.statusRow}>
                    {/* Current Token Card */}
                    <View style={styles.statusCard}>
                        <View style={[styles.iconCircle, { backgroundColor: colors.background }]}>
                            <Ionicons name="people" size={24} color={colors.primary} />
                        </View>
                        <Text style={styles.statusLabel}>{t('currentToken')}</Text>
                        <Text style={[styles.statusValue, { color: colors.primary }]}>
                            {isQueueLoading ? '...' : (queueStatus.currentToken || 'N/A')}
                        </Text>
                    </View>

                    {/* Next Available Card */}
                    <View style={styles.statusCard}>
                        <View style={[styles.iconCircle, { backgroundColor: colors.background }]}>
                            <Ionicons name="calendar" size={24} color={colors.success} />
                        </View>
                        <Text style={styles.statusLabel}>{t('nextAvailable')}</Text>
                        <Text style={[styles.statusValue, { color: colors.success }]}>
                            {isQueueLoading ? '...' : (queueStatus.nextAvailableToken || 'N/A')}
                        </Text>
                    </View>
                </View>

                {/* Next Available Slot (Large Card) */}
                <View style={[styles.card, styles.nextSlotCard]}>
                    <View style={styles.cardHeader}>
                        <View>
                            <Text style={styles.cardTitle}>{t('nextAvailableSlot')}</Text>
                            {doctors[activeDoctorIndex] && (
                                <Text style={{ fontSize: 12, color: colors.primary, marginTop: 2 }}>
                                    For {doctors[activeDoctorIndex].fullName}
                                </Text>
                            )}
                        </View>
                        <Ionicons name="time-outline" size={20} color={colors.primary} />
                    </View>
                    <Text style={styles.waitTimeText}>
                        {t('estimatedWaitTime')}{' '}
                        <Text style={{ color: colors.primary }}>~{queueStatus.estimatedWaitTime} minutes</Text>
                    </Text>

                    <TouchableOpacity
                        style={styles.bookButton}
                        onPress={() => {
                            const currentDoctor = doctors[activeDoctorIndex];
                            if (currentDoctor) {
                                handleBookToken(currentDoctor);
                            }
                        }}
                    >
                        <Text style={styles.bookButtonText}>Book Appointment</Text>
                    </TouchableOpacity>
                </View>

                {/* Live Queue Status */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t('liveQueueStatus')}</Text>

                    <View style={styles.progressRow}>
                        <Text style={styles.progressLabel}>{t('currentProgress')}</Text>
                        <Text style={styles.progressValue}>
                            {queueStatus.currentToken
                                ? `Appointment ${queueStatus.currentToken} ${t('beingServed')}`
                                : 'Waiting for doctor to start next appointment...'}
                        </Text>
                    </View>

                    {/* Progress Bar */}
                    <View style={styles.progressBarBackground}>
                        <View style={[styles.progressBarFill, { width: `${queueStatus.progressPercentage}%` }]} />
                    </View>

                    <View style={styles.queueStatsRow}>
                        <Text style={styles.queueLabel}>{t('peopleInQueue')}</Text>
                        <Text style={styles.queueValue}>
                            {queueStatus.totalInQueue} {t('patientsWaiting')}
                        </Text>
                    </View>
                </View>

                {/* Services Offered */}
                <View style={styles.card}>
                    <Text style={[styles.cardTitle, { marginBottom: 12 }]}>
                        {t('servicesOffered')}
                    </Text>
                    <View style={styles.tagsContainer}>
                        {[
                            t('generalConsultation'),
                            t('healthCheckup'),
                            t('prescriptionRefill'),
                            t('vaccination'),
                            t('minorProcedures'),
                        ].map((service, index) => (
                            <View key={index} style={styles.tag}>
                                <Text style={styles.tagText}>{service}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Bottom Spacer for FAB */}
                <View style={{ height: 80 }} />
            </ScrollView>

            <BookingTypeModal
                visible={isBookingModalVisible}
                onClose={() => setIsBookingModalVisible(false)}
                onSelectMyself={handleSelectMyself}
                onSelectSomeoneElse={handleSelectSomeoneElse}
            />
        </View>
    );
}



const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background, // Global BG
    },
    headerBackground: {
        backgroundColor: colors.header, // Deep Teal
        height: 170 + STATUSBAR_HEIGHT,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 0,
        paddingTop: STATUSBAR_HEIGHT,
    },
    headerSafeArea: {
        flex: 1,
    },
    headerContent: {
        paddingHorizontal: 20,
        paddingTop: 15,
    },
    greeting: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textWhite,
        marginBottom: 6,
    },
    subGreeting: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.9)',
    },
    scrollView: {
        flex: 1,
        paddingTop: 140 + STATUSBAR_HEIGHT,
    },
    scrollContainer: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        flexGrow: 1,
    },
    doctorCard: {
        width: width - 40,
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: colors.border,
    },
    doctorInfoRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    imageContainer: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
    },
    doctorImage: {
        width: '100%',
        height: '100%',
    },
    doctorDetails: {
        flex: 1,
        justifyContent: 'center',
    },
    doctorName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 4,
    },
    specialty: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 6,
    },
    experienceRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    experienceText: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '600',
        marginLeft: 4,
    },
    divider: {
        height: 1,
        backgroundColor: colors.inputBorder,
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    infoTextContainer: {
        marginLeft: 8,
        flex: 1,
    },
    clinicName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
    },
    infoText: {
        fontSize: 13,
        color: colors.textMuted,
        marginLeft: 8,
        flex: 1,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statusCard: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 16,
        width: '48%',
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    iconCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        // Backgrounds set dynamically in style prop, consider moving here if constant
    },
    statusLabel: {
        fontSize: 14,
        color: colors.textMuted,
        marginBottom: 4,
    },
    statusValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    card: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    nextSlotCard: {
        borderWidth: 1,
        borderColor: colors.border, // Gold border
        backgroundColor: colors.background, // Cream bg
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
    },
    waitTimeText: {
        fontSize: 14,
        color: colors.textMuted,
        marginBottom: 16,
    },
    bookButton: {
        backgroundColor: colors.buttonPrimary, // Gold
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    bookButtonText: {
        color: colors.buttonText, // Dark Teal
        fontSize: 16,
        fontWeight: 'bold',
    },
    progressRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
        marginTop: 8,
        alignItems: 'flex-start', // Ensure alignment top for wrapped text
    },
    progressLabel: {
        fontSize: 13,
        color: colors.textMuted,
    },
    progressValue: {
        fontSize: 13,
        color: colors.primary,
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
        marginLeft: 10,
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: colors.inputBorder,
        borderRadius: 4,
        marginBottom: 12,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: colors.primary,
        borderRadius: 4,
    },
    queueStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    queueLabel: {
        fontSize: 13,
        color: colors.textMuted,
    },
    queueValue: {
        fontSize: 13,
        color: colors.textMain,
        fontWeight: '600',
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tag: {
        backgroundColor: colors.inputBackground, // Or a light tint of primary
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.inputBorder,
    },
    tagText: {
        fontSize: 12,
        color: colors.textMuted,
    },
    doctorCarouselContainer: {
        marginTop: -50,
        marginHorizontal: -20,
        minHeight: 250,
    },
    doctorCarousel: {},
    doctorCardWrapper: {
        width: width,
        alignItems: 'center',
    },
});
