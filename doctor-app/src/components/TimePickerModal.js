import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';

const TimePickerModal = ({ visible, onClose, onConfirm, initialTime = '09:00' }) => {
    const [selectedHour, setSelectedHour] = useState('09');
    const [selectedMinute, setSelectedMinute] = useState('00');

    useEffect(() => {
        if (visible && initialTime) {
            const [h, m] = initialTime.split(':');
            setSelectedHour(h || '09');
            setSelectedMinute(m || '00');
        }
    }, [visible, initialTime]);

    const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
    const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

    const handleConfirm = () => {
        onConfirm(`${selectedHour}:${selectedMinute}`);
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Select Time</Text>
                    </View>

                    <View style={styles.pickerBody}>
                        {/* Hours Column */}
                        <View style={styles.column}>
                            <Text style={styles.columnHeader}>Hour</Text>
                            <ScrollView
                                style={styles.scrollContainer}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.scrollContent}
                            >
                                {hours.map((hour) => (
                                    <TouchableOpacity
                                        key={hour}
                                        style={[
                                            styles.timeItem,
                                            selectedHour === hour && styles.selectedTimeItem
                                        ]}
                                        onPress={() => setSelectedHour(hour)}
                                    >
                                        <Text style={[
                                            styles.timeText,
                                            selectedHour === hour && styles.selectedTimeText
                                        ]}>
                                            {hour}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* Separator */}
                        <View style={styles.separatorContainer}>
                            <Text style={styles.separator}>:</Text>
                        </View>

                        {/* Minutes Column */}
                        <View style={styles.column}>
                            <Text style={styles.columnHeader}>Minute</Text>
                            <ScrollView
                                style={styles.scrollContainer}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.scrollContent}
                            >
                                {minutes.map((minute) => (
                                    <TouchableOpacity
                                        key={minute}
                                        style={[
                                            styles.timeItem,
                                            selectedMinute === minute && styles.selectedTimeItem
                                        ]}
                                        onPress={() => setSelectedMinute(minute)}
                                    >
                                        <Text style={[
                                            styles.timeText,
                                            selectedMinute === minute && styles.selectedTimeText
                                        ]}>
                                            {minute}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.button, styles.confirmButton]}
                            onPress={handleConfirm}
                        >
                            <Text style={styles.confirmButtonText}>Confirm</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        elevation: 99,
    },
    modalContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        width: '85%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
        overflow: 'hidden',
    },
    header: {
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1A202C',
    },
    pickerBody: {
        flexDirection: 'row',
        height: 250,
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    column: {
        flex: 1,
        alignItems: 'center',
    },
    columnHeader: {
        fontSize: 14,
        fontWeight: '500',
        color: '#718096',
        marginBottom: 8,
    },
    scrollContainer: {
        width: '100%',
    },
    scrollContent: {
        paddingBottom: 20,
    },
    separatorContainer: {
        justifyContent: 'center',
        paddingHorizontal: 10,
        paddingTop: 20, // Offset for header
    },
    separator: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#2D3748',
    },
    timeItem: {
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
        marginVertical: 2,
    },
    selectedTimeItem: {
        backgroundColor: '#007AFF', // Blue highlight
    },
    timeText: {
        fontSize: 18,
        color: '#2D3748',
    },
    selectedTimeText: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    buttonContainer: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    button: {
        flex: 1,
        paddingVertical: 15,
        alignItems: 'center',
    },
    cancelButton: {
        borderRightWidth: 1,
        borderRightColor: '#E2E8F0',
    },
    confirmButton: {
        // No extra style needed
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#718096',
    },
    confirmButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#007AFF',
    },
});

export default TimePickerModal;
