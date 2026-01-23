import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ScreenWrapper = ({ children, backgroundColor, statusBarColor }) => {
    return (
        <SafeAreaView style={[styles.container, backgroundColor && { backgroundColor }]} edges={['top', 'left', 'right']}>
            <StatusBar barStyle="dark-content" backgroundColor={statusBarColor || "#FFF9E6"} />
            <View style={styles.content}>
                {children}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF9E6', // Cream background
    },
    content: {
        flex: 1,
    },
});

export default ScreenWrapper;
