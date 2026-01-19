import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useClinic } from '../contexts/ClinicContext';
import { colors } from '../utils/colors';

const ProfileModal = ({ visible, onClose, data }) => {
    const { profilePhoto, setProfilePhoto } = useClinic();

    const {
        name = 'N/A',
        phoneNumber = 'N/A',
        email = 'N/A',
        specialization = 'N/A',
        licenseNumber = 'N/A',
        clinicName = 'N/A',
        clinicAddress = 'N/A'
    } = data || {};

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permission Required', 'Please allow access to your photo library to upload a profile photo.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5, // Reduce quality to keep string size manageable
            base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            // Use base64 string if available, otherwise fallback to URI
            const imageUri = asset.base64
                ? `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`
                : asset.uri;

            setProfilePhoto(imageUri);
            Alert.alert('Success', 'Profile photo updated successfully!');
        }
    };

    const getUserInitial = () => {
        if (data && data.name) {
            return data.name.charAt(0).toUpperCase();
        }
        return 'D'; // Default to 'D' for Doctor
    };

    const deletePhoto = () => {
        Alert.alert(
            'Delete Photo',
            'Are you sure you want to remove your profile photo?',
            [
                {
                    text: 'Cancel',
                    style: 'cancel'
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        setProfilePhoto(null);
                        Alert.alert('Success', 'Profile photo removed successfully!');
                    }
                }
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Profile Details</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Feather name="x" size={24} color="#718096" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                        bounces={true}
                    >
                        {/* Profile Photo Section */}
                        <View style={styles.photoSection}>
                            <View style={styles.photoContainer}>
                                {profilePhoto ? (
                                    <Image source={{ uri: profilePhoto }} style={styles.profilePhoto} />
                                ) : (
                                    <View style={styles.photoPlaceholder}>
                                        <Text style={styles.photoPlaceholderText}>{getUserInitial()}</Text>
                                    </View>
                                )}
                                <TouchableOpacity style={styles.editPhotoButton} onPress={pickImage}>
                                    <Feather name="camera" size={16} color="#FFFFFF" />
                                </TouchableOpacity>
                                {profilePhoto && (
                                    <TouchableOpacity style={styles.deletePhotoButton} onPress={deletePhoto}>
                                        <Feather name="trash-2" size={16} color="#FFFFFF" />
                                    </TouchableOpacity>
                                )}
                            </View>
                            <Text style={styles.photoHint}>
                                {profilePhoto ? 'Tap camera to change or trash to delete' : 'Tap camera icon to add photo'}
                            </Text>
                        </View>

                        {/* Personal Information */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Feather name="user" size={18} color={colors.primary} />
                                <Text style={styles.sectionTitle}>Personal Information</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Name:</Text>
                                <Text style={styles.value}>{name}</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Phone:</Text>
                                <Text style={styles.value}>{phoneNumber}</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Email:</Text>
                                <Text style={styles.value}>{email}</Text>
                            </View>
                        </View>

                        {/* Professional Details */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Feather name="briefcase" size={18} color={colors.primary} />
                                <Text style={styles.sectionTitle}>Professional Details</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Specialization:</Text>
                                <Text style={styles.value}>{specialization}</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>License:</Text>
                                <Text style={styles.value}>{licenseNumber || 'N/A'}</Text>
                            </View>
                        </View>

                        {/* Clinic Details */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Feather name="home" size={18} color={colors.primary} />
                                <Text style={styles.sectionTitle}>Clinic Details</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Clinic Name:</Text>
                                <Text style={styles.value}>{clinicName}</Text>
                            </View>

                            <View style={styles.infoRow}>
                                <Text style={styles.label}>Address:</Text>
                                <Text style={styles.value}>{clinicAddress}</Text>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </View>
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
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        maxHeight: '85%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
        color: '#1A202C',
    },
    closeButton: {
        padding: 4,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 24,
    },
    photoSection: {
        alignItems: 'center',
        marginTop: 24,
        marginBottom: 24,
        paddingBottom: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    photoContainer: {
        position: 'relative',
        marginBottom: 8,
    },
    profilePhoto: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F7FAFC',
    },
    photoPlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    photoPlaceholderText: {
        fontSize: 40,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    editPhotoButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.secondary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    deletePhotoButton: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#EF4444',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    photoHint: {
        fontSize: 11,
        color: '#718096',
        marginTop: 4,
        textAlign: 'center',
        paddingHorizontal: 16,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primary,
    },
    infoRow: {
        marginBottom: 8,
    },
    label: {
        fontSize: 12,
        color: '#718096',
        marginBottom: 2,
    },
    value: {
        fontSize: 15,
        color: '#2D3748',
        fontWeight: '500',
    },
});

export default ProfileModal;
