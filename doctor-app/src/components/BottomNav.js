import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useQueue } from '../contexts/QueueContext';
import { useAlerts } from '../contexts/AlertsContext';
import { useClinic } from '../contexts/ClinicContext';

const BottomNav = ({ activeTab, navigation }) => {
    const { waitingCount } = useQueue();
    const { unreadCount } = useAlerts();
    // Use ClinicContext for consistent profile data across all screens
    const { profileData, clinicStatus } = useClinic();

    const tabs = [
        { name: 'Dashboard', icon: 'home', route: 'Dashboard' },
        { name: 'Queue', icon: 'users', route: 'Queue', badge: waitingCount > 0 ? waitingCount.toString() : null },
        { name: 'Schedule', icon: 'calendar', route: 'Schedule' },
        { name: 'Alerts', icon: 'bell', route: 'Alerts', badge: unreadCount > 0 ? unreadCount.toString() : null },
        { name: 'Settings', icon: 'settings', route: 'Settings' },
    ];

    const handlePress = (tab) => {
        if (tab.route && tab.route !== activeTab) {
            // Navigate without passing params - screens will use ClinicContext
            navigation.navigate(tab.route);
        }
    };

    return (
        <View style={styles.bottomNav}>
            {tabs.map((tab) => {
                const isActive = activeTab === tab.name;
                return (
                    <TouchableOpacity
                        key={tab.name}
                        style={styles.navItem}
                        onPress={() => handlePress(tab)}
                    >
                        {tab.badge && (
                            <View style={styles.navBadge}>
                                <Text style={styles.navBadgeText}>{tab.badge}</Text>
                            </View>
                        )}
                        <Feather
                            name={tab.icon}
                            size={20}
                            color={isActive ? colors.primary : colors.textMuted}
                            style={isActive ? styles.navIconActive : styles.navIcon}
                        />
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
        position: 'relative',
    },
    navIcon: {
        marginBottom: 4,
        opacity: 0.5,
    },
    navIconActive: {
        marginBottom: 4,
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
        top: 4,
        right: 20,
        backgroundColor: colors.error, // Red
        borderRadius: 10,
        minWidth: 18,
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    navBadgeText: {
        fontSize: 10,
        color: colors.textWhite,
        fontWeight: '700',
    },
});

export default BottomNav;
