import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const Footer = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>© 2025 Navabharatha Clinic. All rights reserved.</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#005454', // Deep Teal Footer
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        color: '#A0AEC0', // Light grey text
        fontSize: 12,
    },
});

export default Footer;
