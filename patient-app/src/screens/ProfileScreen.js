import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, ScrollView, TouchableOpacity, Switch, Modal, Platform, StatusBar, Image } from 'react-native';
import { colors } from '../utils/colors';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useLocalization } from '../context/LocalizationContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SectionHeader = ({ title }) => (
    <Text style={styles.sectionHeader}>{title}</Text>
);

const SettingItem = ({ icon, title, subtitle, hasSwitch, value, onValueChange, hasChevron, onPress, isDestructive }) => (
    <TouchableOpacity
        style={styles.settingItem}
        onPress={onPress}
        disabled={!onPress && !hasSwitch}
    >
        <View style={styles.settingLeft}>
            {icon && <Ionicons name={icon} size={22} color={isDestructive ? '#E74C3C' : colors.textSecondary} style={styles.settingIcon} />}
            <View>
                <Text style={[styles.settingTitle, isDestructive && { color: '#E74C3C' }]}>{title}</Text>
                {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
            </View>
        </View>
        <View style={styles.settingRight}>
            {hasSwitch && (
                <Switch
                    trackColor={{ false: '#767577', true: colors.primary }}
                    thumbColor={colors.white}
                    ios_backgroundColor="#3e3e3e"
                    onValueChange={onValueChange}
                    value={value}
                />
            )}
            {hasChevron && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {typeof value === 'string' && <Text style={styles.valueText}>{value}</Text>}
                    <Ionicons name="chevron-forward" size={20} color="#BDC3C7" />
                </View>
            )}
        </View>
    </TouchableOpacity>
);

export default function ProfileScreen({ navigation }) {
    const { userData, updateUserData, logout } = useUser();
    const { t } = useLocalization();
    const insets = useSafeAreaInsets();
    const [pushNotifications, setPushNotifications] = useState(true);
    const [bookingConfirmations, setBookingConfirmations] = useState(true);
    const [appointmentReminders, setAppointmentReminders] = useState(true);
    // Removed local state, using userData directly for these two
    // const [delayNotices, setDelayNotices] = useState(true);
    // const [promotionalUpdates, setPromotionalUpdates] = useState(false);

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 15 }]}>
                <Text style={styles.headerTitle}>{t('profileSettings')}</Text>
                <Text style={styles.headerSubtitle}>{t('manageAccount')}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* User Details Card */}
                <View style={styles.card}>
                    <View style={styles.profileHeader}>
                        <View style={styles.avatarContainer}>
                            {userData.profileImage ? (
                                <Image source={{ uri: userData.profileImage }} style={styles.avatarImage} />
                            ) : (
                                <Ionicons name="person-outline" size={30} color={colors.primary} />
                            )}
                        </View>
                        <View style={styles.profileInfo}>
                            <Text style={styles.userName}>{userData.name}</Text>
                            <Text style={styles.userId}>{t('patientId')}: {userData.patientId}</Text>
                        </View>
                    </View>

                    <View style={styles.contactInfo}>
                        <View style={styles.contactRow}>
                            <Ionicons name="call-outline" size={18} color={colors.textSecondary} />
                            <Text style={styles.contactText}>{userData.phone}</Text>
                        </View>
                        <View style={styles.contactRow}>
                            <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                            <Text style={styles.contactText}>{userData.email}</Text>
                        </View>
                        <View style={styles.contactRow}>
                            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
                            <Text style={styles.contactText}>{t('age')}: {userData.age} • {userData.gender}</Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={styles.editButton}
                        onPress={() => navigation.navigate('EditProfile')}
                    >
                        <Text style={styles.editButtonText}>{t('editProfile')}</Text>
                    </TouchableOpacity>
                </View>



                {/* Notification Settings */}
                <View style={styles.card}>
                    <SectionHeader title={t('notificationSettings')} />
                    <SettingItem
                        title={t('delayNotices')}
                        subtitle={t('alertForDelays')}
                        hasSwitch
                        value={userData.delayNotices ?? true}
                        onValueChange={(val) => updateUserData({ delayNotices: val })}
                    />
                    <SettingItem
                        title={t('promotionalUpdates')}
                        subtitle={t('newsAndOffers')}
                        hasSwitch
                        value={userData.promotionalUpdates ?? false}
                        onValueChange={(val) => updateUserData({ promotionalUpdates: val })}
                    />
                </View>

                {/* More */}
                <View style={styles.card}>
                    <SectionHeader title={t('more')} />
                    <SettingItem title={t('helpSupport')} hasChevron onPress={() => navigation.navigate('HelpSupport')} />
                    <SettingItem title={t('termsConditions')} hasChevron onPress={() => navigation.navigate('TermsConditions')} />
                    <SettingItem title={t('privacyPolicy')} hasChevron onPress={() => navigation.navigate('PrivacyPolicy')} />
                    <SettingItem title={t('aboutApp')} hasChevron onPress={() => navigation.navigate('AboutApp')} />
                </View>

                {/* Logout */}
                <TouchableOpacity
                    style={styles.logoutButton}
                    onPress={() => {
                        logout();
                    }}
                >
                    <Ionicons name="log-out-outline" size={20} color="#E74C3C" />
                    <Text style={styles.logoutText}>{t('logout')}</Text>
                </TouchableOpacity>

                <View style={{ height: 20 }} />
            </ScrollView>


        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        backgroundColor: colors.primary,
        paddingHorizontal: 20,
        paddingBottom: 20,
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
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        marginTop: 15, // Separate card from header
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: 15,
        paddingHorizontal: 20,
        paddingTop: 25, // Increased top padding to push text down
        paddingBottom: 20,
        marginBottom: 15,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    avatarContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FFF3E0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    profileInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 4,
    },
    userId: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '500',
    },
    contactInfo: {
        marginBottom: 20,
    },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    contactText: {
        fontSize: 14,
        color: colors.textMain,
        marginLeft: 10,
    },
    editButton: {
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
    },
    editButtonText: {
        color: colors.primary,
        fontWeight: '600',
        fontSize: 14,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 15,
    },
    settingItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    settingIcon: {
        marginRight: 15,
    },
    settingTitle: {
        fontSize: 15,
        color: colors.textMain,
        fontWeight: '500',
    },
    settingSubtitle: {
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: 2,
    },
    settingRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    valueText: {
        fontSize: 14,
        color: colors.primary,
        marginRight: 5,
    },
    logoutButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.white,
        paddingVertical: 15,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#E74C3C',
    },
    logoutText: {
        color: '#E74C3C',
        fontWeight: '600',
        fontSize: 16,
        marginLeft: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.white,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 30,
        maxHeight: '50%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
    },
    languageOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    languageText: {
        fontSize: 16,
        color: colors.textMain,
    },
});
