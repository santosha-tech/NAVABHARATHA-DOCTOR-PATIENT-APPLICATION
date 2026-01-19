import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { Feather } from '@expo/vector-icons';

import { Platform } from 'react-native';

const DatePickerDropdown = ({ selectedDate, onSelectDate }) => {
    const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

    const showDatePicker = () => {
        setDatePickerVisibility(true);
    };

    const hideDatePicker = () => {
        setDatePickerVisibility(false);
    };

    const handleConfirm = (date) => {
        // Format to YYYY-MM-DD
        const dateStr = date.toISOString().split('T')[0];
        onSelectDate(dateStr);
        hideDatePicker();
    };

    // Format for display: "13 Jan 2026"
    const getDisplayDate = (dateStr) => {
        if (!dateStr) return 'Select Date';
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    if (Platform.OS === 'web') {
        return (
            <View style={styles.container}>
                <View style={styles.dropdownButton}>
                    <Feather name="calendar" size={16} color="#718096" />
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => onSelectDate(e.target.value)}
                        style={{
                            border: 'none',
                            outline: 'none',
                            fontSize: '15px',
                            fontWeight: '600',
                            color: '#2D3748',
                            fontFamily: 'System-ui',
                            background: 'transparent'
                        }}
                    />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={showDatePicker} style={styles.dropdownButton}>
                <Feather name="calendar" size={16} color="#718096" />
                <Text style={styles.dateText}>{getDisplayDate(selectedDate)}</Text>
            </TouchableOpacity>

            <DateTimePickerModal
                isVisible={isDatePickerVisible}
                mode="date"
                date={selectedDate ? new Date(selectedDate) : new Date()}
                onConfirm={handleConfirm}
                onCancel={hideDatePicker}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        // marginBottom: 15, // Handled by parent
    },
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16, // Clean horizontal padding
        paddingVertical: 8,   // Compact vertical padding (pill style)
        borderRadius: 20,     // Slimmer rounded pill
        borderWidth: 1,
        borderColor: '#E2E8F0', // Light border
        gap: 8,
        // Soft Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1, // Subtle blur
    },

    dateText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#2D3748',
    },
});

export default DatePickerDropdown;
