import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, FlatList, Dimensions, Platform, StatusBar, Alert } from 'react-native';
import { colors } from '../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import { useLocalization } from '../context/LocalizationContext';
import { useUser } from '../context/UserContext';
import CustomAlert from '../components/CustomAlert'; // Import CustomAlert

const { width } = Dimensions.get('window');
const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 35 : 0;

// Tokens are now managed dynamically in UserContext

const TabButton = ({ title, isActive, onPress }) => (
    <TouchableOpacity
        style={[styles.tabButton, isActive && styles.activeTabButton]}
        onPress={onPress}
    >
        <Text style={[styles.tabText, isActive && styles.activeTabText]}>{title}</Text>
    </TouchableOpacity>
);

const TokenCard = ({ item, onCancel, onReschedule }) => {
    const { t } = useLocalization();
    const isActive = ['Waiting', 'Booked', 'Active', 'Upcoming'].includes(item.status);

    let statusColor = colors.textSecondary;
    let statusBg = '#F0F0F0';

    if (isActive) {
        statusColor = '#27AE60'; // Green
        statusBg = '#E8F8F5';
    } else if (item.status === 'Upcoming') {
        statusColor = '#2980B9'; // Blue
        statusBg = '#EBF5FB';
    }

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.tokenNumberContainer}>
                    <Text style={[styles.tokenNumber, { color: colors.primary }]}>{item.tokenNumber}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                        <Text style={[styles.statusText, { color: statusColor }]}>
                            {item.status ? t(item.status.toLowerCase()) : 'Unknown'}
                        </Text>
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </View>

            <Text style={styles.doctorName}>{item.doctorName}</Text>

            <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.infoText}>{item.date} • {item.time}</Text>
            </View>

            <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.infoText}>{item.clinic}</Text>
            </View>

            {isActive && (
                <>
                    <View style={styles.divider} />
                    <View style={styles.divider} />

                    {/* Reschedule Button in place of progress bar */}
                    <TouchableOpacity
                        style={{
                            marginBottom: 10,
                            padding: 10,
                            backgroundColor: 'white',
                            borderRadius: 8,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: colors.primary
                        }}
                        onPress={() => onReschedule(item)}
                    >
                        <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Reschedule</Text>
                    </TouchableOpacity>

                    {/* Cancel Button */}
                    <TouchableOpacity
                        style={{
                            marginTop: 15,
                            padding: 10,
                            backgroundColor: '#FFEBEE',
                            borderRadius: 8,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: '#FFCDD2'
                        }}
                        onPress={() => onCancel(item)}
                    >
                        <Text style={{ color: '#D32F2F', fontWeight: 'bold' }}>Cancel Appointment</Text>
                    </TouchableOpacity>
                </>
            )}
        </View>
    );
};

export default function MyTokensScreen({ route, navigation }) {
    const { t } = useLocalization();
    const { bookedTokens, cancelToken } = useUser(); // Get booked tokens from context
    const [activeTab, setActiveTab] = useState('Active');

    // Custom Alert State
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        buttons: []
    });

    const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

    const handleReschedule = (token) => {
        // Navigate to BookToken with necessary params
        // We need: doctor object (at least doctorId and fullName)
        const doctor = {
            doctorId: token.doctorId || token.DoctorId, // Handle casing mismatch if any
            fullName: token.doctorName,
            clinicName: token.clinic,
            clinicAddress: token.address
        };

        navigation.navigate('BookToken', {
            doctor: doctor,
            bookingFor: 'self',
            oldTokenId: token.id,
            oldTokenDate: token.date // Pass the date to restrict rescheduling to this day
        });
    };

    const handleCancel = (token) => {

        setAlertConfig({
            visible: true,
            title: "Cancel Appointment",
            message: "Are you sure you want to cancel this appointment? This action cannot be undone.",
            buttons: [
                { text: "No", style: "cancel", onPress: hideAlert },
                {
                    text: "Yes, Cancel",
                    style: 'destructive',
                    onPress: async () => {
                        hideAlert();
                        // The token object from server uses 'id' for TokenId
                        if (token.id) {
                            await cancelToken(token.id);
                        } else {
                            console.error("Token ID missing for cancellation", token);
                            setAlertConfig({
                                visible: true,
                                title: "Error",
                                message: "Could not identify token to cancel. Please refresh.",
                                buttons: [{ text: "OK", onPress: hideAlert }]
                            });
                        }
                    }
                }
            ]
        });
    };


    const filteredTokens = bookedTokens.filter(token => {
        if (activeTab === 'All') return true;
        if (activeTab === 'Active') return ['Active', 'Upcoming', 'Booked', 'Waiting', 'InRoom'].includes(token.status);
        if (activeTab === 'Past') return ['Past', 'Completed', 'Cancelled', 'Expired', 'Missed'].includes(token.status);
        return true;
    });

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('myTokens')}</Text>
                <Text style={styles.headerSubtitle}>{t('trackAppointments')}</Text>
            </View>

            {/* Tab Selector */}
            <View style={styles.tabContainer}>
                <TabButton title={t('active')} isActive={activeTab === 'Active'} onPress={() => setActiveTab('Active')} />
                <TabButton title={t('past')} isActive={activeTab === 'Past'} onPress={() => setActiveTab('Past')} />
                <TabButton title={t('all')} isActive={activeTab === 'All'} onPress={() => setActiveTab('All')} />
            </View>

            {/* Token List */}
            {filteredTokens.length > 0 ? (
                <FlatList
                    data={filteredTokens}
                    renderItem={({ item }) => <TokenCard item={item} onCancel={handleCancel} onReschedule={handleReschedule} />}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View style={styles.emptyContainer}>
                    <Ionicons name="calendar-outline" size={80} color="#CCC" />
                    <Text style={styles.emptyTitle}>No Appointments Yet</Text>
                    <Text style={styles.emptyText}>
                        Book your first appointment to see it here
                    </Text>
                </View>
            )}
            {/* Custom Alert Component */}
            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                buttons={alertConfig.buttons}
                onClose={hideAlert}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background, // Use Global Theme BG
    },
    header: {
        backgroundColor: colors.primary,
        paddingHorizontal: 20,
        paddingTop: 15 + STATUSBAR_HEIGHT, // Status bar padding for Android
        paddingBottom: 20, // Space for tabs to overlap
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.white,
        marginBottom: 5,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: colors.white,
        marginHorizontal: 20,
        marginTop: -15, // Overlap header
        borderRadius: 15,
        padding: 5,
        marginBottom: 20,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
    },
    activeTabButton: {
        backgroundColor: colors.primary,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    activeTabText: {
        color: colors.white,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    tokenNumberContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tokenNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        marginRight: 10,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    doctorName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    infoText: {
        fontSize: 14,
        color: colors.textSecondary,
        marginLeft: 6,
    },
    divider: {
        height: 1,
        backgroundColor: '#EEEEEE',
        marginVertical: 10,
    },
    activeFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    footerText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textSecondary,
    },
    progressBarBg: {
        height: 6,
        backgroundColor: '#EEEEEE',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: colors.primary,
        borderRadius: 3,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#666',
        marginTop: 20,
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
    },
});
