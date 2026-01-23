import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ContactModal from './ContactModal';
import { colors } from '../utils/colors';

const Header = ({ backgroundColor, textColor, title, showBack, navigation }) => {
    const [modalVisible, setModalVisible] = useState(false);

    return (
        <>
            <View style={[styles.container, backgroundColor && { backgroundColor }]}>
                {/* Left Side: Back Button OR Logo */}
                <View style={styles.leftContainer}>
                    {showBack && navigation ? (
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <Feather name="arrow-left" size={24} color={textColor || colors.textMain} />
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.logoIcon}>
                            <Image
                                source={require('../../assets/logo.png')}
                                style={styles.logoImage}
                                resizeMode="contain"
                            />
                        </View>
                    )}

                    {/* Title (if present) */}
                    {title && (
                        <Text style={[styles.headerTitle, textColor && { color: textColor }]}>
                            {title}
                        </Text>
                    )}
                </View>

                {/* Right Side: Contact Button */}
                <TouchableOpacity onPress={() => setModalVisible(true)}>
                    <Text style={[styles.contactText, textColor && { color: textColor }]}>Contact</Text>
                </TouchableOpacity>
            </View>

            <ContactModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
            />
        </>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: colors.background,
    },
    leftContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    logoIcon: {
        width: 40,
        height: 40,
        backgroundColor: colors.cardBackground,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    logoImage: {
        width: '100%',
        height: '100%',
    },
    backButton: {
        padding: 5,
        marginLeft: -5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMain,
    },
    contactText: {
        fontSize: 16,
        color: colors.textMain,
        fontWeight: '500',
    },
});

export default Header;
