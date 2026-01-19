import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import ContactModal from './ContactModal';
import { colors } from '../utils/colors';

const Header = () => {
    const [modalVisible, setModalVisible] = useState(false);

    return (
        <>
            <View style={styles.container}>
                {/* Logo */}
                <View style={styles.logoContainer}>
                    <View style={styles.logoIcon}>
                        <Image
                            source={require('../../assets/logo.png')}
                            style={styles.logoImage}
                            resizeMode="contain"
                        />
                    </View>
                </View>

                <TouchableOpacity onPress={() => setModalVisible(true)}>
                    <Text style={styles.contactText}>Contact</Text>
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
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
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
    contactText: {
        fontSize: 16,
        color: colors.textMain,
        fontWeight: '500',
    },
});

export default Header;
