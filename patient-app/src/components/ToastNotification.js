import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, PanResponder, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../context/UserContext';
import { colors } from '../utils/colors';

const ToastNotification = () => {
    const insets = useSafeAreaInsets();
    const { toast, hideToast } = useUser();
    const translateY = useRef(new Animated.Value(-150)).current;

    useEffect(() => {
        if (toast.visible) {
            // Slide Down
            Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
                speed: 12,
                bounciness: 5,
            }).start();

            // Auto hide after 4 seconds
            const timer = setTimeout(() => {
                handleHide();
            }, 4000);

            return () => clearTimeout(timer);
        } else {
            handleHide();
        }
    }, [toast.visible]);

    const handleHide = () => {
        Animated.timing(translateY, {
            toValue: -150, // Slide back up
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            if (toast.visible) hideToast();
        });
    };

    // Swipe to dismiss
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return Math.abs(gestureState.dy) > 10;
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dy < -20) {
                    // Swiped up
                    handleHide();
                }
            },
        })
    ).current;

    if (!toast.visible) return null;

    const getIcon = () => {
        switch (toast.type) {
            case 'success': return 'checkmark-circle';
            case 'error': return 'alert-circle';
            case 'warning': return 'warning';
            default: return 'notifications';
        }
    };

    const getColor = () => {
        switch (toast.type) {
            case 'success': return '#4CAF50';
            case 'error': return '#F44336';
            case 'warning': return '#FF9800';
            default: return colors.primary || '#2196F3';
        }
    };

    return (
        <Animated.View
            {...panResponder.panHandlers}
            style={[
                styles.container,
                {
                    top: insets.top + 10, // Just below status bar
                    transform: [{ translateY }],
                }
            ]}
        >
            <View style={[styles.content, { borderLeftColor: getColor() }]}>
                <View style={[styles.iconContainer, { backgroundColor: getColor() + '20' }]}>
                    <Ionicons name={getIcon()} size={24} color={getColor()} />
                </View>
                <View style={styles.textContainer}>
                    <Text style={styles.title}>{toast.title || 'Notification'}</Text>
                    <Text style={styles.message} numberOfLines={2}>{toast.message}</Text>
                </View>
                <TouchableOpacity onPress={handleHide} style={styles.closeButton}>
                    <Ionicons name="close" size={20} color="#999" />
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 20,
        right: 20,
        zIndex: 10000,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
        borderLeftWidth: 4,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 2,
    },
    message: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    closeButton: {
        padding: 4,
        marginLeft: 8,
    },
});

export default ToastNotification;
