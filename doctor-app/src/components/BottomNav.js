import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useQueue } from '../contexts/QueueContext';
import { useAlerts } from '../contexts/AlertsContext';
import { useClinic } from '../contexts/ClinicContext';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BottomNav = ({ activeTab, navigation }) => {
    const { waitingCount } = useQueue();
    const { unreadCount } = useAlerts();
    const { profileData, clinicStatus } = useClinic();
    const insets = useSafeAreaInsets();

    // ... tabs definition ...

    const tabs = [
        { name: 'Dashboard', icon: 'home', route: 'Dashboard' },
        { name: 'Queue', icon: 'users', route: 'Queue', badge: waitingCount > 0 ? waitingCount.toString() : null },
        { name: 'Schedule', icon: 'calendar', route: 'Schedule' },
        { name: 'Alerts', icon: 'bell', route: 'Alerts', badge: unreadCount > 0 ? unreadCount.toString() : null },
        { name: 'Settings', icon: 'settings', route: 'Settings' },
    ];

    const handlePress = (tab) => {
        if (tab.route && tab.route !== activeTab) {
            navigation.navigate(tab.route);
        }
    };

    return (
        <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            {tabs.map((tab) => {
                const isActive = activeTab === tab.name;
                return (
                    <TouchableOpacity
                        key={tab.name}
                        style={styles.navItem}
                        onPress={() => handlePress(tab)}
                    >
                        <View style={styles.iconContainer}>
                            <Feather
                                name={tab.icon}
                                size={20}
                                color={isActive ? colors.primary : colors.textMuted}
                                style={isActive ? styles.navIconActive : styles.navIcon}
                            />
                            {tab.badge && (
                                <View style={styles.navBadge}>
                                    <Text style={styles.navBadgeText}>{tab.badge}</Text>
                                </View>
                            )}
                        </View>
                        <Text style={isActive ? styles.navTextActive : styles.navText}>
                            {tab.name}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

import { colors } from '../utils/colors';

const styles = StyleSheet.create({
    bottomNav: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        backgroundColor: colors.cardBackground,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    navItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
    },
    iconContainer: {
        position: 'relative', // Anchor for badge
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
        width: 30, // Fixed width to ensure badge position is consistent relative to icon center
    },
    navIcon: {
        opacity: 0.5,
    },
    navIconActive: {
        opacity: 1,
    },
    navText: {
        fontSize: 11,
        color: colors.textMuted,
    },
    navTextActive: {
        fontSize: 11,
        color: colors.primary, // Teal
        fontWeight: '600',
    },
    navBadge: {
        position: 'absolute',
        top: -6,
        right: -8, // Negative value to push it outside the icon
        backgroundColor: colors.error, // Red
        borderRadius: 10,
        minWidth: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
        borderWidth: 1,
        borderColor: colors.cardBackground, // Optional: white border to separate from icon
    },
    navBadgeText: {
        fontSize: 10,
        color: colors.textWhite,
        fontWeight: '700',
    },
});

export default BottomNav;
