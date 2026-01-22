import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../utils/colors';
import { useUser } from '../context/UserContext';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PatientCard = ({ patient, onPress }) => {
    return (
        <TouchableOpacity style={styles.patientCard} onPress={() => onPress(patient)}>
            <View style={styles.cardContent}>
                <View style={styles.avatarContainer}>
                    <Ionicons name="person-outline" size={24} color={colors.primary} />
                </View>
                <View style={styles.patientInfo}>
                    <Text style={styles.patientName}>{patient.fullName}</Text>
                    <Text style={styles.patientDetails}>
                        {patient.age} years • {patient.gender}
                    </Text>
                    <View style={styles.relationshipBadge}>
                        <Text style={styles.relationshipText}>{patient.relationship}</Text>
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </View>
        </TouchableOpacity>
    );
};

export default function SavedPatientsScreen({ navigation }) {
    const { savedPatients } = useUser();
    const insets = useSafeAreaInsets();

    const handleSelectPatient = (patient) => {
        // Navigate to BookToken with selected patient details
        navigation.navigate('BookToken', {
            patientDetails: {
                fullName: patient.fullName,
                age: patient.age,
                gender: patient.gender,
                phoneNumber: patient.phoneNumber,
                relationship: patient.relationship
            }
        });
    };

    const handleAddNewPatient = () => {
        navigation.navigate('PatientDetails');
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Who is this booking for?</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                {/* Saved Patients List */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Saved Patients</Text>
                    <Text style={styles.sectionSubtitle}>Select a patient to continue booking</Text>

                    {savedPatients.length > 0 ? (
                        <View style={styles.patientsList}>
                            {savedPatients.map((patient) => (
                                <PatientCard
                                    key={patient.id}
                                    patient={patient}
                                    onPress={handleSelectPatient}
                                />
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
                            <Text style={styles.emptyText}>No saved patients yet</Text>
                        </View>
                    )}
                </View>

                {/* Add New Patient Button */}
                <TouchableOpacity style={styles.addButton} onPress={handleAddNewPatient}>
                    <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
                    <Text style={styles.addButtonText}>Add Another Person</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7FA',
    },
    header: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
    },
    scrollContainer: {
        padding: 20,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    patientsList: {
        gap: 12,
    },
    patientCard: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFF3E0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    patientInfo: {
        flex: 1,
    },
    patientName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.textMain,
        marginBottom: 4,
    },
    patientDetails: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 6,
    },
    relationshipBadge: {
        alignSelf: 'flex-start',
        backgroundColor: '#E3F2FD',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    relationshipText: {
        fontSize: 12,
        color: '#1976D2',
        fontWeight: '500',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 12,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        paddingVertical: 16,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.primary,
        borderStyle: 'dashed',
    },
    addButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primary,
        marginLeft: 8,
    },
});
