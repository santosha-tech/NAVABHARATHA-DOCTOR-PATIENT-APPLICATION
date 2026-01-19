// SwipeNavigator.js - Wrapper component for swipe gesture navigation
import React from 'react';
import { View, Dimensions, PanResponder, StyleSheet } from 'react-native';

// Screen order for navigation
const SCREEN_ORDER = ['Dashboard', 'Queue', 'Schedule', 'Alerts', 'Settings'];

const SwipeNavigator = ({ children, currentScreen, navigation }) => {
    const screenWidth = Dimensions.get('window').width;

    // Find current screen index
    const currentIndex = SCREEN_ORDER.indexOf(currentScreen);

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                // Only respond to horizontal swipe gestures
                return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 30;
            },
            onPanResponderRelease: (evt, gestureState) => {
                const threshold = 50;

                if (gestureState.dx < -threshold && currentIndex < SCREEN_ORDER.length - 1) {
                    // Swipe left - go to next screen
                    navigation.navigate(SCREEN_ORDER[currentIndex + 1]);
                } else if (gestureState.dx > threshold && currentIndex > 0) {
                    // Swipe right - go to previous screen
                    navigation.navigate(SCREEN_ORDER[currentIndex - 1]);
                }
            },
        })
    ).current;

    return (
        <View style={styles.container} {...panResponder.panHandlers}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});

export default SwipeNavigator;
