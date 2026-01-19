import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Linking, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../utils/colors';

const ContactModal = ({ visible, onClose }) => {
    const contactInfo = {
        phone: '+91-7996078472',
        email: 'support@tokensboy.com'
    };

    const handleCall = () => {
        Linking.openURL(`tel:${contactInfo.phone}`);
    };

    const handleEmail = () => {
        Linking.openURL(`mailto:${contactInfo.email}`);
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.backdrop}
                activeOpacity={1}
                onPress={onClose}
            >
                <TouchableOpacity
                    style={styles.modalContainer}
                    activeOpacity={1}
                    onPress={(e) => e.stopPropagation()}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>Contact Support</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Feather name="x" size={24} color={colors.textWhite} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.description}>
                        Please contact our support team to reset your password.
                    </Text>

                    <View style={styles.contactItem}>
                        <View style={styles.iconContainer}>
                            <Feather name="phone" size={20} color={colors.primary} />
                        </View>
                        <View style={styles.contactDetails}>
                            <Text style={styles.contactLabel}>Phone Support</Text>
                            <TouchableOpacity onPress={handleCall}>
                                <Text style={styles.contactValue}>{contactInfo.phone}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.contactItem}>
                        <View style={styles.iconContainer}>
                            <Feather name="mail" size={20} color={colors.primary} />
                        </View>
                        <View style={styles.contactDetails}>
                            <Text style={styles.contactLabel}>Email Support</Text>
                            <TouchableOpacity onPress={handleEmail}>
                                <Text style={styles.contactValue}>{contactInfo.email}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.okButton} onPress={onClose}>
                        <Text style={styles.okButtonText}>OK</Text>
                    </TouchableOpacity>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: colors.primary, // Deep Teal Background
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textWhite,
    },
    closeButton: {
        padding: 4,
    },
    description: {
        fontSize: 14,
        color: colors.lightPrimary,
        marginBottom: 24,
        lineHeight: 20,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderRadius: 12,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF5F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    contactDetails: {
        flex: 1,
    },
    contactLabel: {
        fontSize: 12,
        color: '#718096',
        marginBottom: 2,
    },
    contactValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2D3748',
    },
    okButton: {
        backgroundColor: colors.buttonPrimary,
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    okButtonText: {
        color: colors.buttonText,
        fontSize: 16,
        fontWeight: '600',
    },
});

export default ContactModal;
