import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ProfileModal from './ProfileModal';
import NotificationsModal from './NotificationsModal';
import { useClinic } from '../contexts/ClinicContext';
import { useAlerts } from '../contexts/AlertsContext';
import { colors } from '../utils/colors';

const AppHeader = () => {
    const [profileModalVisible, setProfileModalVisible] = useState(false);
    const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);

    // Get profile data and clinic status from global context
    const { profileData, clinicStatus, profilePhoto } = useClinic();
    const { unreadCount } = useAlerts();

    const getStatusStyle = () => {
        switch (clinicStatus) {
            case 'open':
                return styles.statusBadgeOpen;
            case 'paused':
                return styles.statusBadgePaused;
            case 'closed':
                return styles.statusBadgeClosed;
            default:
                return styles.statusBadgeOpen;
        }
    };

    const getStatusText = () => {
        switch (clinicStatus) {
            case 'open':
                return 'Clinic Open';
            case 'paused':
                return 'Clinic Paused';
            case 'closed':
                return 'Clinic Closed';
            default:
                return 'Clinic Open';
        }
    };

    const getUserInitial = () => {
        if (profileData && profileData.name) {
            return profileData.name.charAt(0).toUpperCase();
        }
        return 'D'; // Default to 'D' for Doctor
    };

    return (
        <>
            <View style={styles.headerContainer}>
                <View style={styles.logoContainer}>
                    <Image
                        source={require('../../assets/logo.png')}
                        style={styles.logoImage}
                        resizeMode="contain"
                    />
                </View>
                <View style={styles.headerRight}>
                    <View style={[styles.statusBadge, getStatusStyle()]}>
                        <Text style={styles.statusText}>{getStatusText()}</Text>
                    </View>



                    <TouchableOpacity
                        style={styles.profileIcon}
                        onPress={() => setProfileModalVisible(true)}
                    >
                        {profilePhoto ? (
                            <Image source={{ uri: profilePhoto }} style={styles.profileIconImage} />
                        ) : (
                            <Text style={styles.profileIconText}>{getUserInitial()}</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <ProfileModal
                visible={profileModalVisible}
                onClose={() => setProfileModalVisible(false)}
                data={profileData}
            />

            <NotificationsModal
                visible={notificationsModalVisible}
                onClose={() => setNotificationsModalVisible(false)}
            />
        </>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: colors.background, // Cream
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoImage: {
        width: 40,
        height: 40,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    statusBadge: {
        backgroundColor: '#E2E8F0',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginRight: 5,
    },
    statusBadgeOpen: {
        backgroundColor: '#C6F6D5',
    },
    statusBadgePaused: {
        backgroundColor: '#FEF3C7',
    },
    statusBadgeClosed: {
        backgroundColor: '#FEE2E2',
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#2D3748',
        textTransform: 'uppercase',
    },
    iconButton: {
        position: 'relative',
        padding: 5,
    },
    badge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: '#E53E3E',
        width: 16,
        height: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#FFF',
    },
    badgeText: {
        color: 'white',
        fontSize: 9,
        fontWeight: 'bold',
    },
    profileIcon: {
        width: 36,
        height: 36,
        backgroundColor: colors.primary, // Deep Teal
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    profileIconText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    profileIconImage: {
        width: 36,
        height: 36,
        borderRadius: 18,
    },
});

export default AppHeader;
