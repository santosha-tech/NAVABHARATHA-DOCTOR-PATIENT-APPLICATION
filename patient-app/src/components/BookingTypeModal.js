import React from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';

export default function BookingTypeModal({ visible, onClose, onSelectMyself, onSelectSomeoneElse }) {
    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.modalOverlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContent}>
                            <View style={styles.header}>
                                <Text style={styles.title}>Who is this booking for?</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color="white" />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity style={[styles.optionCard, styles.myselfCard]} onPress={onSelectMyself}>
                                <View style={[styles.iconContainer, { backgroundColor: '#FF5722' }]}>
                                    <Ionicons name="person-circle-outline" size={32} color="white" />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionTitle}>For Myself</Text>
                                    <Text style={styles.optionSubtitle}>Book a token for your consultation</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity style={[styles.optionCard, styles.someoneElseCard]} onPress={onSelectSomeoneElse}>
                                <View style={[styles.iconContainer, { backgroundColor: '#2979FF' }]}>
                                    <Ionicons name="people-outline" size={28} color="white" />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionTitle}>For Someone Else</Text>
                                    <Text style={styles.optionSubtitle}>Book a token for family or friends</Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: colors.primary, // Deep Teal (Match Logo)
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center', // Center title properly
        alignItems: 'center',
        marginBottom: 24,
        position: 'relative',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textWhite, // White text on Teal
        textAlign: 'center',
    },
    closeButton: {
        position: 'absolute',
        right: 0,
        padding: 4,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 16,
        backgroundColor: 'white', // White cards
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    myselfCard: {
        borderColor: colors.secondary, // Gold border
    },
    someoneElseCard: {
        borderColor: colors.lightPrimary, // Light Teal border
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textMain, // Dark Teal
        marginBottom: 4,
    },
    optionSubtitle: {
        fontSize: 13,
        color: colors.textMuted, // Gray
    },
});
