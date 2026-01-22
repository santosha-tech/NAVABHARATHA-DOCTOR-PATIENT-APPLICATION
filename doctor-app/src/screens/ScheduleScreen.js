import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal, Image, Platform, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import ScreenWrapper from '../components/ScreenWrapper';
import BottomNav from '../components/BottomNav';
import TimePickerModal from '../components/TimePickerModal';
import AppHeader from '../components/AppHeader';
import SwipeNavigator from '../components/SwipeNavigator';

import { colors } from '../utils/colors';
import { useSchedule } from '../contexts/ScheduleContext';

const ScheduleScreen = ({ navigation }) => {

    // Use Schedule Context
    const {
        breaks,
        toggleBreak,
        addBreak,
        updateBreak,
        deleteBreak,
        holidays,
        addHoliday,
        deleteHoliday,
        activeOverride,
        setOverride,
        cancelOverride,
        maxTokens,
        setMaxTokens,
        // Date Specific Props
        viewingDate,
        isDateOverride,
        loadScheduleForDate,
        updateClinicHours
    } = useSchedule();

    // Time Picker Modal State
    const [timePickerVisible, setTimePickerVisible] = useState(false);

    // Clinic Hours State (New)
    // Clinic Hours State (New) - These will sync with Context
    const [clinicStart, setClinicStart] = useState('09:00');
    const [clinicEnd, setClinicEnd] = useState('13:00'); // Default to 13:00 per schema
    const [eveningStart, setEveningStart] = useState('17:00');
    const [eveningEnd, setEveningEnd] = useState('21:00');

    // Date Picker for Schedule Override
    const [scheduleDatePickerVisible, setScheduleDatePickerVisible] = useState(false);
    const [scheduleDate, setScheduleDate] = useState(null); // Local state for Date Picker selection logic




    // ... (rest of state)
    const [currentTimeField, setCurrentTimeField] = useState(null);
    const [currentTimeValue, setCurrentTimeValue] = useState('09:00');

    // Sync local state with context when context updates
    const {
        morningStart: ctxMorningStart,
        morningEnd: ctxMorningEnd,
        eveningStart: ctxEveningStart,
        eveningEnd: ctxEveningEnd
    } = useSchedule();

    useEffect(() => {
        setClinicStart(ctxMorningStart || '09:00');
        setClinicEnd(ctxMorningEnd || '13:00');
        setEveningStart(ctxEveningStart || '17:00');
        setEveningEnd(ctxEveningEnd || '21:00');
    }, [ctxMorningStart, ctxMorningEnd, ctxEveningStart, ctxEveningEnd, viewingDate]);

    // Handle Schedule Date Selection
    const handleScheduleDateConfirm = (date) => {
        const formattedDate = moment(date).format("YYYY-MM-DD");
        setScheduleDate(formattedDate);
        setScheduleDatePickerVisible(false);
        loadScheduleForDate(formattedDate); // Load settings for this date
    };

    const handleClearScheduleDate = () => {
        setScheduleDate(null);
        loadScheduleForDate(null); // Load default settings
    };

    const handleSaveClinicHours = () => {
        // Validation handled in Context or API
        updateClinicHours(clinicStart, clinicEnd, eveningStart, eveningEnd, maxTokens, viewingDate);
    };

    // ... (rest of component code until Clinic Hours Card)

    // ...

    // ... (rest of component code)
    // ... (rest of state)
    // ... (rest of state declarations)
    const [modalVisible, setModalVisible] = useState(false);
    const [newBreakName, setNewBreakName] = useState('');
    const [newBreakStart, setNewBreakStart] = useState('');
    const [newBreakEnd, setNewBreakEnd] = useState('');

    // Override Modal State
    const [overrideModalVisible, setOverrideModalVisible] = useState(false);
    const [overrideType, setOverrideType] = useState('Emergency Mode');
    const [overrideDropdownVisible, setOverrideDropdownVisible] = useState(false);
    const overrideOptions = ['Emergency Mode', 'Extended Hours', 'Reduced Hours', 'Closed'];
    const [overrideReason, setOverrideReason] = useState('');
    const [modifiedStartTime, setModifiedStartTime] = useState('');
    const [modifiedEndTime, setModifiedEndTime] = useState('');

    // Edit Break Modal State
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editingBreak, setEditingBreak] = useState(null);
    const [editBreakName, setEditBreakName] = useState('');
    const [editBreakStart, setEditBreakStart] = useState('');
    const [editBreakEnd, setEditBreakEnd] = useState('');

    // Holiday Modal State
    const [holidayModalVisible, setHolidayModalVisible] = useState(false);
    const [newHolidayName, setNewHolidayName] = useState('');
    const [newHolidayFrom, setNewHolidayFrom] = useState('');
    const [newHolidayTo, setNewHolidayTo] = useState('');

    // ... (Date Picker handlers - kept same)
    // Date Picker State
    const [fromPickerVisible, setFromPickerVisible] = useState(false);
    const [toPickerVisible, setToPickerVisible] = useState(false);

    // Format date input as user types
    const formatDateInput = (text) => {
        // Remove non-numeric characters
        const cleaned = text.replace(/[^0-9]/g, '');

        // Format as DD-MM-YYYY
        if (cleaned.length <= 2) {
            return cleaned;
        } else if (cleaned.length <= 4) {
            return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
        } else {
            return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 4)}-${cleaned.slice(4, 8)}`;
        }
    };

    const handleFromDateChange = (text) => {
        const formatted = formatDateInput(text);
        setNewHolidayFrom(formatted);
    };

    const handleToDateChange = (text) => {
        const formatted = formatDateInput(text);
        setNewHolidayTo(formatted);
    };

    const showFromPicker = () => {
        setFromPickerVisible(true);
    };

    const hideFromPicker = () => {
        setFromPickerVisible(false);
    };

    const handleFromConfirm = (date) => {
        const formattedDate = moment(date).format("DD-MM-YYYY");
        setNewHolidayFrom(formattedDate);
        hideFromPicker();
    };

    const showToPicker = () => {
        setToPickerVisible(true);
    };

    const hideToPicker = () => {
        setToPickerVisible(false);
    };

    const handleToConfirm = (date) => {
        const formattedDate = moment(date).format("DD-MM-YYYY");
        setNewHolidayTo(formattedDate);
        hideToPicker();
    };

    const handleAddHoliday = () => {
        if (newHolidayName && newHolidayFrom && newHolidayTo) {
            const newHoliday = {
                id: Date.now(),
                name: newHolidayName,
                fromDate: newHolidayFrom,
                toDate: newHolidayTo
            };
            addHoliday(newHoliday);
            setHolidayModalVisible(false);
            setNewHolidayName('');
            setNewHolidayFrom('');
            setNewHolidayTo('');
        } else {
            alert('Please fill in all fields');
        }
    };

    const handleDeleteHoliday = (id) => {
        deleteHoliday(id);
    };


    // Open time picker for specific field
    const openTimePicker = (field, currentValue) => {
        setCurrentTimeField(field);
        setCurrentTimeValue(currentValue || '09:00');
        setTimePickerVisible(true);
    };



    // Handle time selection
    const handleTimeConfirm = (time) => {
        switch (currentTimeField) {
            case 'clinicStart':
                setClinicStart(time);
                break;
            case 'clinicEnd':
                setClinicEnd(time);
                break;
            case 'eveningStart':
                setEveningStart(time);
                break;
            case 'eveningEnd':
                setEveningEnd(time);
                break;
            case 'breakStart':
                setNewBreakStart(time);
                break;
            case 'breakEnd':
                setNewBreakEnd(time);
                break;
            case 'editBreakStart':
                setEditBreakStart(time);
                break;
            case 'editBreakEnd':
                setEditBreakEnd(time);
                break;
            case 'overrideStart':
                setModifiedStartTime(time);
                break;
            case 'overrideEnd':
                setModifiedEndTime(time);
                break;
        }
        // No need to close here, TimePickerModal calls onClose automatically
        // But we DO need to update the onClose prop in the render
    };

    const handleAddBreak = () => {
        if (newBreakName && newBreakStart && newBreakEnd) {
            const newBreak = {
                id: Date.now(),
                name: newBreakName,
                time: `${newBreakStart} - ${newBreakEnd}`,
                enabled: true
            };
            addBreak(newBreak);
            setModalVisible(false);
            setNewBreakName('');
            setNewBreakStart('');
            setNewBreakEnd('');
        } else {
            alert('Please fill in all fields');
        }
    };

    const handleSetOverride = () => {
        if (modifiedStartTime && modifiedEndTime) {
            // Save override data
            const override = {
                type: overrideType,
                reason: overrideReason,
                startTime: modifiedStartTime,
                endTime: modifiedEndTime
            };
            setOverride(override);
            setOverrideModalVisible(false);
            // Reset fields
            setOverrideReason('');
            setModifiedStartTime('');
            setModifiedEndTime('');
        } else {
            alert('Please fill in start and end times');
        }
    };

    const handleCancelOverride = () => {
        cancelOverride();
    };

    const handleEditBreak = (breakItem) => {
        setEditingBreak(breakItem);
        setEditBreakName(breakItem.name);
        // Parse the time string "13:00 - 14:00" to get start and end
        const [start, end] = breakItem.time.split(' - ');
        setEditBreakStart(start);
        setEditBreakEnd(end);
        setEditModalVisible(true);
    };

    const handleSaveBreakChanges = () => {
        if (editBreakName && editBreakStart && editBreakEnd) {
            const updatedBreak = {
                ...editingBreak,
                name: editBreakName,
                time: `${editBreakStart} - ${editBreakEnd}`
            };
            updateBreak(updatedBreak);
            setEditModalVisible(false);
            setEditingBreak(null);
            setEditBreakName('');
            setEditBreakStart('');
            setEditBreakEnd('');
        } else {
            alert('Please fill in all fields');
        }
    };

    const handleDeleteBreak = (id) => {
        deleteBreak(id);
    };

    return (
        <ScreenWrapper>
            <SwipeNavigator currentScreen="Schedule" navigation={navigation}>
                <View style={{ flex: 1 }}>
                    <AppHeader />

                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        <View style={styles.mainContent}>
                            <View style={styles.pageHeader}>
                                <Text style={styles.pageTitle}>Schedule Management</Text>
                                <Text style={styles.pageSubtitle}>Manage your clinic hours and appointments</Text>
                            </View>


                            {/* Clinic Hours Section */}
                            <View style={[styles.card, viewingDate && { borderColor: '#FF8800', borderWidth: 1 }]}>
                                {/* Header Row */}
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                                    <View style={{ flex: 1, marginRight: 10 }}>
                                        <Text style={styles.cardTitle}>
                                            {viewingDate ? `Schedule: ${moment(viewingDate).format('DD MMM')}` : "Default Hours"}
                                        </Text>
                                        {viewingDate && <Text style={{ fontSize: 12, color: '#718096' }}>{moment(viewingDate).format('YYYY')}</Text>}
                                    </View>

                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                        {viewingDate && (
                                            <TouchableOpacity onPress={handleClearScheduleDate} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Feather name="rotate-ccw" size={14} color={colors.error} style={{ marginRight: 4 }} />
                                                <Text style={{ color: colors.error, fontSize: 12, fontWeight: '600' }}>Reset</Text>
                                            </TouchableOpacity>
                                        )}
                                        <TouchableOpacity onPress={() => setScheduleDatePickerVisible(true)}>
                                            <Feather name="calendar" size={20} color={viewingDate ? colors.accent : colors.textMuted} />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Input Rows with Wrapping */}
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                                    {/* Morning Start */}
                                    <View style={[styles.inputGroup, { minWidth: '45%' }]}>
                                        <Text style={styles.label}>Morning Start</Text>
                                        <TouchableOpacity
                                            style={styles.timeButton}
                                            onPress={() => openTimePicker('clinicStart', clinicStart)}
                                        >
                                            <Text style={styles.timeButtonText}>{clinicStart}</Text>
                                            <Feather name="clock" size={18} color="#718096" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Morning End */}
                                    <View style={[styles.inputGroup, { minWidth: '45%' }]}>
                                        <Text style={styles.label}>Morning End</Text>
                                        <TouchableOpacity
                                            style={styles.timeButton}
                                            onPress={() => openTimePicker('clinicEnd', clinicEnd)}
                                        >
                                            <Text style={styles.timeButtonText}>{clinicEnd}</Text>
                                            <Feather name="clock" size={18} color="#718096" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Evening Start */}
                                    <View style={[styles.inputGroup, { minWidth: '45%' }]}>
                                        <Text style={styles.label}>Evening Start</Text>
                                        <TouchableOpacity
                                            style={styles.timeButton}
                                            onPress={() => openTimePicker('eveningStart', eveningStart)}
                                        >
                                            <Text style={styles.timeButtonText}>{eveningStart || '--:--'}</Text>
                                            <Feather name="clock" size={18} color="#718096" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Evening End */}
                                    <View style={[styles.inputGroup, { minWidth: '45%' }]}>
                                        <Text style={styles.label}>Evening End</Text>
                                        <TouchableOpacity
                                            style={styles.timeButton}
                                            onPress={() => openTimePicker('eveningEnd', eveningEnd)}
                                        >
                                            <Text style={styles.timeButtonText}>{eveningEnd || '--:--'}</Text>
                                            <Feather name="clock" size={18} color="#718096" />
                                        </TouchableOpacity>
                                    </View>

                                    {/* Max Tokens */}
                                    <View style={[styles.inputGroup, { width: '100%', marginTop: 4 }]}>
                                        <Text style={styles.label}>Max Tokens/Slot</Text>
                                        <TextInput
                                            style={[styles.numberInput, { textAlign: 'center', width: '100%' }]}
                                            value={String(maxTokens)}
                                            onChangeText={setMaxTokens}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                </View>

                                {/* UPDATE BUTTON */}
                                <TouchableOpacity
                                    style={{
                                        backgroundColor: colors.buttonPrimary,
                                        padding: 12,
                                        borderRadius: 8,
                                        alignItems: 'center',
                                        marginTop: 20
                                    }}
                                    onPress={handleSaveClinicHours}
                                >
                                    <Text style={{ color: colors.buttonText, fontWeight: 'bold', fontSize: 16 }}>
                                        {viewingDate ? "Update for This Date" : "Update Default Schedule"}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Break Times Section */}
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Break Times</Text>

                                {breaks.map((item) => (
                                    <View key={item.id} style={styles.breakItem}>
                                        <View style={styles.checkboxContainer}>
                                            <TouchableOpacity
                                                style={[styles.checkbox, item.enabled && styles.checkboxChecked]}
                                                onPress={() => toggleBreak(item.id)}
                                            >
                                                {item.enabled && <Text style={styles.checkmark}>✓</Text>}
                                            </TouchableOpacity>
                                            <View>
                                                <Text style={styles.breakName}>{item.name}</Text>
                                                <Text style={styles.breakTime}>{item.time}</Text>
                                            </View>
                                        </View>
                                        <View style={styles.breakActions}>
                                            <TouchableOpacity onPress={() => handleEditBreak(item)} style={styles.editButton}>
                                                <Text style={styles.editText}>Edit</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => handleDeleteBreak(item.id)} style={styles.deleteButton}>
                                                <Feather name="trash-2" size={16} color={colors.error} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}

                                <TouchableOpacity style={styles.addBreakButton} onPress={() => setModalVisible(true)}>
                                    <Text style={styles.addBreakText}>+ Add Break</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Holiday Section */}
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Holidays</Text>

                                {holidays.map((holiday) => (
                                    <View key={holiday.id} style={styles.holidayItem}>
                                        <View style={styles.holidayInfo}>
                                            <Text style={styles.holidayName}>{holiday.name}</Text>
                                            <Text style={styles.holidayDates}>
                                                {holiday.fromDate} - {holiday.toDate}
                                            </Text>
                                        </View>
                                        <TouchableOpacity onPress={() => handleDeleteHoliday(holiday.id)}>
                                            <Feather name="trash-2" size={18} color={colors.error} />
                                        </TouchableOpacity>
                                    </View>
                                ))}

                                <TouchableOpacity style={styles.addBreakButton} onPress={() => setHolidayModalVisible(true)}>
                                    <Text style={styles.addBreakText}>+ Add Holiday</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Same-Day Overrides Section */}
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>Same-Day Overrides</Text>

                                {activeOverride ? (
                                    <View style={styles.overrideDisplay}>
                                        <View style={styles.overrideHeader}>
                                            <Text style={styles.overrideTitle}>{activeOverride.type} Active</Text>
                                        </View>
                                        <Text style={styles.overrideTime}>
                                            Modified hours: {activeOverride.startTime} - {activeOverride.endTime}
                                        </Text>
                                        {activeOverride.reason && (
                                            <Text style={styles.overrideReason}>Reason: {activeOverride.reason}</Text>
                                        )}
                                        <TouchableOpacity
                                            style={styles.cancelOverrideButton}
                                            onPress={handleCancelOverride}
                                        >
                                            <Text style={styles.cancelOverrideText}>Cancel Override</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        style={styles.overrideButton}
                                        onPress={() => setOverrideModalVisible(true)}
                                    >
                                        <Text style={styles.overrideButtonText}>Set Today's Override</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                        </View>
                    </ScrollView>

                    {/* Add Break Modal */}
                    <Modal
                        animationType="fade"
                        transparent={true}
                        visible={modalVisible}
                        onRequestClose={() => setModalVisible(false)}
                    >
                        <View style={styles.modalOverlay}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Add Break Time</Text>
                                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                                        <Feather name="x" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalBody}>
                                    <View style={styles.modalInputGroup}>
                                        <Text style={styles.label}>Break Name</Text>
                                        <TextInput
                                            style={styles.modalInput}
                                            placeholder="e.g., Tea Break"
                                            value={newBreakName}
                                            onChangeText={(text) => setNewBreakName(text.replace(/[^a-zA-Z\s]/g, ''))}
                                        />
                                    </View>

                                    <View style={styles.modalRow}>
                                        <View style={[styles.modalInputGroup, { flex: 1, marginRight: 10 }]}>
                                            <Text style={styles.label}>Start Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('breakStart', newBreakStart || '09:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {newBreakStart || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color={colors.textMuted} />
                                            </TouchableOpacity>
                                        </View>
                                        <View style={[styles.modalInputGroup, { flex: 1 }]}>
                                            <Text style={styles.label}>End Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('breakEnd', newBreakEnd || '10:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {newBreakEnd || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color={colors.textMuted} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.modalFooter}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => setModalVisible(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.addButton}
                                        onPress={handleAddBreak}
                                    >
                                        <Text style={styles.addButtonText}>Add Break</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal>

                    {/* Override Modal */}
                    {overrideModalVisible && (
                        <View style={[styles.modalOverlay, StyleSheet.absoluteFill, { zIndex: 10 }]}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Set Schedule Override</Text>
                                    <TouchableOpacity onPress={() => setOverrideModalVisible(false)}>
                                        <Feather name="x" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalBody}>
                                    <View style={[styles.modalInputGroup, { zIndex: 20 }]}>
                                        <Text style={styles.label}>Override Reason / Type</Text>
                                        <TouchableOpacity
                                            style={styles.pickerContainer}
                                            onPress={() => setOverrideDropdownVisible(!overrideDropdownVisible)}
                                        >
                                            <Text style={styles.pickerText}>{overrideType}</Text>
                                            <Feather name={overrideDropdownVisible ? "chevron-up" : "chevron-down"} size={20} color={colors.textMuted} />
                                        </TouchableOpacity>
                                        {overrideDropdownVisible && (
                                            <View style={styles.dropdownList}>
                                                {['Emergency', 'Extended Hours'].map((option) => (
                                                    <TouchableOpacity
                                                        key={option}
                                                        style={[
                                                            styles.dropdownOption,
                                                            overrideType === option && styles.dropdownOptionSelected
                                                        ]}
                                                        onPress={() => {
                                                            setOverrideType(option);
                                                            setOverrideDropdownVisible(false);
                                                        }}
                                                    >
                                                        <Text style={[
                                                            styles.dropdownOptionText,
                                                            overrideType === option && styles.dropdownOptionTextSelected
                                                        ]}>
                                                            {option}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        )}
                                    </View>

                                    <View style={styles.modalInputGroup}>
                                        <Text style={styles.label}>Reason (Optional)</Text>
                                        <TextInput
                                            style={styles.textAreaInput}
                                            placeholder="e.g., Staff shortage, Emergency cases"
                                            value={overrideReason || ''}
                                            onChangeText={setOverrideReason}
                                            multiline
                                            numberOfLines={3}
                                        />
                                    </View>

                                    <View style={styles.modalRow}>
                                        <View style={[styles.modalInputGroup, { flex: 1, marginRight: 10 }]}>
                                            <Text style={styles.label}>Modified Start Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('overrideStart', modifiedStartTime || '09:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {modifiedStartTime || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color={colors.textMuted} />
                                            </TouchableOpacity>
                                        </View>
                                        <View style={[styles.modalInputGroup, { flex: 1 }]}>
                                            <Text style={styles.label}>Modified End Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('overrideEnd', modifiedEndTime || '17:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {modifiedEndTime || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color={colors.textMuted} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.modalFooter}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => setOverrideModalVisible(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.addButton}
                                        onPress={handleSetOverride}
                                    >
                                        <Text style={styles.addButtonText}>Set Override</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Edit Break Modal */}
                    {editModalVisible && (
                        <View style={[styles.modalOverlay, StyleSheet.absoluteFill, { zIndex: 10 }]}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Edit Break Time</Text>
                                    <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                        <Feather name="x" size={20} color="#718096" />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalBody}>
                                    <View style={styles.modalInputGroup}>
                                        <Text style={styles.label}>Break Name</Text>
                                        <TextInput
                                            style={styles.modalInput}
                                            placeholder="e.g., Lunch Break"
                                            value={editBreakName || ''}
                                            onChangeText={(text) => setEditBreakName(text.replace(/[^a-zA-Z\s]/g, ''))}
                                        />
                                    </View>

                                    <View style={styles.modalRow}>
                                        <View style={[styles.modalInputGroup, { flex: 1, marginRight: 10 }]}>
                                            <Text style={styles.label}>Start Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('editBreakStart', editBreakStart || '09:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {editBreakStart || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color="#718096" />
                                            </TouchableOpacity>
                                        </View>
                                        <View style={[styles.modalInputGroup, { flex: 1 }]}>
                                            <Text style={styles.label}>End Time</Text>
                                            <TouchableOpacity
                                                style={styles.timeButton}
                                                onPress={() => openTimePicker('editBreakEnd', editBreakEnd || '10:00')}
                                            >
                                                <Text style={styles.timeButtonText}>
                                                    {editBreakEnd || '--:--'}
                                                </Text>
                                                <Feather name="clock" size={18} color="#718096" />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.modalFooter}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => setEditModalVisible(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.addButton}
                                        onPress={handleSaveBreakChanges}
                                    >
                                        <Text style={styles.addButtonText}>Save Changes</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    )}

                    <TimePickerModal
                        visible={timePickerVisible}
                        onClose={() => setTimePickerVisible(false)}
                        onConfirm={handleTimeConfirm}
                        initialTime={currentTimeValue}
                    />



                    {/* Holiday Modal */}
                    {holidayModalVisible && (
                        <View style={[styles.modalOverlay, StyleSheet.absoluteFill, { zIndex: 10 }]}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Add Holiday</Text>
                                    <TouchableOpacity onPress={() => setHolidayModalVisible(false)}>
                                        <Feather name="x" size={20} color="#718096" />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalBody}>
                                    <View style={styles.modalInputGroup}>
                                        <Text style={styles.label}>Holiday Name</Text>
                                        <TextInput
                                            style={styles.modalInput}
                                            value={newHolidayName || ''}
                                            onChangeText={(text) => setNewHolidayName(text.replace(/[^a-zA-Z\s]/g, ''))}
                                            placeholder="e.g. Diwali"
                                        />
                                    </View>
                                    <View style={styles.modalRow}>
                                        <View style={[styles.modalInputGroup, { flex: 1, marginRight: 8 }]}>
                                            <Text style={styles.label}>From Date</Text>
                                            <View style={styles.dateInputButton}>
                                                <TextInput
                                                    style={{ width: '85%', color: '#2D3748', fontSize: 14 }}
                                                    value={newHolidayFrom}
                                                    onChangeText={handleFromDateChange}
                                                    placeholder="DD-MM-YYYY"
                                                    placeholderTextColor="#A0AEC0"
                                                    keyboardType="numeric"
                                                />
                                                {Platform.OS !== 'web' && (
                                                    <TouchableOpacity onPress={showFromPicker}>
                                                        <Feather name="calendar" size={18} color="#718096" />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                        <View style={[styles.modalInputGroup, { flex: 1, marginLeft: 8 }]}>
                                            <Text style={styles.label}>To Date</Text>
                                            <View style={styles.dateInputButton}>
                                                <TextInput
                                                    style={{ width: '85%', color: '#2D3748', fontSize: 14 }}
                                                    value={newHolidayTo}
                                                    onChangeText={handleToDateChange}
                                                    placeholder="DD-MM-YYYY"
                                                    placeholderTextColor="#A0AEC0"
                                                    keyboardType="numeric"
                                                />
                                                {Platform.OS !== 'web' && (
                                                    <TouchableOpacity onPress={showToPicker}>
                                                        <Feather name="calendar" size={18} color="#718096" />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.modalFooter}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => setHolidayModalVisible(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.addButton}
                                        onPress={handleAddHoliday}
                                    >
                                        <Text style={styles.addButtonText}>Add Holiday</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Date Picker Modals */}
                    {Platform.OS !== 'web' && (
                        <DateTimePickerModal
                            isVisible={fromPickerVisible}
                            mode="date"
                            date={new Date()}
                            onConfirm={handleFromConfirm}
                            onCancel={hideFromPicker}
                            minimumDate={new Date()}
                            maximumDate={new Date(2060, 11, 31)}
                        />
                    )}

                    {Platform.OS !== 'web' && (
                        <DateTimePickerModal
                            isVisible={toPickerVisible}
                            mode="date"
                            date={new Date()}
                            onConfirm={handleToConfirm}
                            onCancel={hideToPicker}
                            minimumDate={new Date()}
                            maximumDate={new Date(2060, 11, 31)}
                        />
                    )}

                    {/* Schedule Date Picker */}
                    {Platform.OS !== 'web' && (
                        <DateTimePickerModal
                            isVisible={scheduleDatePickerVisible}
                            mode="date"
                            date={scheduleDate ? new Date(scheduleDate) : new Date()}
                            onConfirm={handleScheduleDateConfirm}
                            onCancel={() => setScheduleDatePickerVisible(false)}
                            minimumDate={moment().add(1, 'day').toDate()} // Allow only future dates (tomorrow onwards)
                        />
                    )}
                </View>
            </SwipeNavigator >

            <BottomNav activeTab="Schedule" navigation={navigation} />
        </ScreenWrapper >
    );
};


const styles = StyleSheet.create({
    saveButton: {
        backgroundColor: colors.primary, // Blue to Primary
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    saveButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 80,
        backgroundColor: colors.lightPrimary, // Light Teal (User Request)
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    pageHeader: {
        marginBottom: 24,
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textMain,
        marginBottom: 4,
    },
    pageSubtitle: {
        fontSize: 15,
        color: colors.textMuted,
    },
    card: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 16,
    },
    hoursRow: {
        flexDirection: 'row',
        gap: 10,
        flexWrap: 'wrap',
    },
    inputGroup: {
        flex: 1,
        minWidth: 90,
    },
    label: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.textMuted,
        marginBottom: 8,
    },
    numberInput: {
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: colors.inputBackground,
        fontSize: 14,
        color: colors.textMain,
        height: 44,
        textAlign: 'center',
    },
    breakItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        backgroundColor: colors.inputBackground,
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderColor: '#CBD5E0',
        borderRadius: 4,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.white,
    },
    checkboxChecked: {
        backgroundColor: colors.secondary, // Gold
        borderColor: colors.secondary,
    },
    checkmark: {
        color: colors.textMain, // Dark text on Gold
        fontSize: 12,
        fontWeight: 'bold',
    },
    breakName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
    },
    breakTime: {
        fontSize: 13,
        color: colors.textMuted,
    },
    editText: {
        fontSize: 13,
        color: colors.secondary, // Gold
        fontWeight: '600',
    },
    breakActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    editButton: {
        paddingHorizontal: 4,
    },
    deleteButton: {
        padding: 4,
    },
    addBreakButton: {
        marginTop: 8,
    },
    addBreakText: {
        fontSize: 14,
        color: colors.secondary, // Gold
        fontWeight: '600',
    },
    overrideButton: {
        backgroundColor: colors.secondary, // Gold
        borderRadius: 8,
        paddingVertical: 14,
        alignItems: 'center',
    },
    overrideButtonText: {
        color: colors.textMain, // Dark on Gold
        fontSize: 15,
        fontWeight: '600',
    },
    overrideDisplay: {
        backgroundColor: '#FFF9E6', // Keeping light yellow/gold tint
        borderRadius: 8,
        padding: 16,
        borderLeftWidth: 4,
        borderLeftColor: colors.secondary,
    },
    overrideHeader: {
        marginBottom: 8,
    },
    overrideTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
    },
    overrideTime: {
        fontSize: 14,
        color: colors.textMain,
        marginBottom: 4,
    },
    overrideReason: {
        fontSize: 13,
        color: colors.textMuted,
        marginBottom: 12,
    },
    cancelOverrideButton: {
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 6,
        paddingVertical: 8,
        paddingHorizontal: 12,
        alignSelf: 'flex-start',
    },
    cancelOverrideText: {
        color: colors.error,
        fontSize: 14,
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: colors.cardBackground,
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        padding: 24,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textMain,
    },
    modalBody: {
        marginBottom: 24,
    },
    modalInputGroup: {
        marginBottom: 16,
    },
    modalInput: {
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: colors.textMain,
        backgroundColor: colors.inputBackground,
    },
    pickerContainer: {
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        backgroundColor: colors.inputBackground,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dropdownList: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        backgroundColor: colors.cardBackground,
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        marginTop: 4,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        zIndex: 20,
    },
    dropdownOption: {
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.inputBackground,
    },
    dropdownOptionSelected: {
        backgroundColor: colors.primary,
    },
    dropdownOptionText: {
        fontSize: 14,
        color: colors.textMain,
    },
    dropdownOptionTextSelected: {
        color: colors.white,
        fontWeight: '600',
    },
    pickerText: {
        fontSize: 14,
        color: colors.textMain,
    },
    textAreaInput: {
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: colors.textMain,
        backgroundColor: colors.inputBackground,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    modalRow: {
        flexDirection: 'row',
    },
    modalFooter: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        backgroundColor: colors.inputBackground,
        alignItems: 'center',
    },
    cancelButtonText: {
        color: colors.textMuted,
        fontWeight: '600',
        fontSize: 15,
    },
    addButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        backgroundColor: colors.buttonPrimary, // Gold
        alignItems: 'center',
    },
    addButtonText: {
        color: colors.buttonText, // Dark on Gold
        fontWeight: '600',
        fontSize: 15,
    },
    timeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: colors.white,
        height: 44,
    },
    timeButtonText: {
        fontSize: 14,
        color: colors.textMain,
    },
    holidayItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        backgroundColor: colors.inputBackground,
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
    },
    holidayInfo: {
        flex: 1,
    },
    holidayName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textMain,
    },
    holidayDates: {
        fontSize: 13,
        color: colors.textMuted,
    },
    dateInputButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: colors.inputBorder,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: colors.inputBackground,
        height: 44,
        minWidth: 0,
        // overflow: 'hidden', // Removed as requested
    },
    dateInputText: {
        fontSize: 14,
        color: colors.textMain,
    },
    placeholderText: {
        fontSize: 14,
        color: colors.textMuted,
    },
});

export default ScheduleScreen;
