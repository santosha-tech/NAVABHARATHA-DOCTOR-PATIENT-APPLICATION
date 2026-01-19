import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../utils/colors';

/**
 * UnifiedPopup Component
 * Consolidates all app alerts/confirmations into a single consistent UI.
 * 
 * Props:
 * - visible: boolean
 * - title: string
 * - message: string
 * - actions: Array<{ text: string, style?: 'default'|'cancel'|'destructive', onPress?: () => void }>
 * - onClose: () => void (called when backdrop is pressed, if allowed)
 */
const UnifiedPopup = ({ visible, title, message, actions = [], onClose }) => {
    const [fadeAnim] = React.useState(new Animated.Value(0));
    const [scaleAnim] = React.useState(new Animated.Value(0.95));

    React.useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    friction: 8,
                    useNativeDriver: true,
                })
            ]).start();
        } else {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }).start();
        }
    }, [visible]);

    // Default "OK" action if none provided
    const safeActions = actions.length > 0 ? actions : [{ text: 'OK', onPress: onClose }];

    return (
        <Modal
            transparent
            visible={visible}
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />

                <Animated.View style={[
                    styles.popupContainer,
                    { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }
                ]}>
                    <View style={styles.content}>
                        {title && <Text style={styles.title}>{title}</Text>}
                        {message && <Text style={styles.message}>{message}</Text>}
                    </View>

                    <View style={[
                        styles.actionsContainer,
                        safeActions.length > 2 && styles.actionsVertical // Stack if > 2 buttons
                    ]}>
                        {safeActions.map((action, index) => {
                            const isPrimary = action.style !== 'cancel' && action.style !== 'destructive'; // Default is primary
                            // Or strictly: style === 'default' or undefined is Primary (Orange)
                            // style === 'cancel' is Secondary
                            // style === 'destructive' is Red? - User spec says "Confirmation" (YES) is primary orange.
                            // Let's iterate user spec mapping:

                            // Spec:
                            // Primary (YES, CONFIRM): Orange Background, White Text
                            // Secondary (NO, CANCEL): Transparent/Light, Dark Orange/Brown Text

                            const isCancel = action.style === 'cancel';
                            const isDestructive = action.style === 'destructive';

                            return (
                                <TouchableOpacity
                                    key={index}
                                    style={[
                                        styles.button,
                                        isCancel ? styles.buttonSecondary : (isDestructive ? styles.buttonDestructive : styles.buttonPrimary),
                                        safeActions.length > 2 && styles.buttonFullWidth
                                    ]}
                                    onPress={() => {
                                        if (action.onPress) action.onPress();
                                        // Context usually handles closing, but we can ensure consistent behavior if needed
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <Text style={[
                                        styles.buttonText,
                                        isCancel ? styles.buttonTextSecondary : (isDestructive ? styles.buttonTextDestructive : styles.buttonTextPrimary)
                                    ]}>
                                        {action.text}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 30, // side padding
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    popupContainer: {
        width: '100%',
        maxWidth: 340,
        backgroundColor: '#006A6A', // Deep Teal (User Request)
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 10,
    },
    content: {
        marginBottom: 24,
        alignItems: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFFFFF', // White for Dark Background
        marginBottom: 10,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        lineHeight: 22,
        color: '#E0F2F1', // Light Teal/White for readability
        textAlign: 'center',
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
    },
    actionsVertical: {
        flexDirection: 'column',
    },
    button: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonFullWidth: {
        flex: 0,
        width: '100%',
    },
    buttonPrimary: {
        backgroundColor: colors.secondary, // Gold for primary action on Dark BG
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    buttonDestructive: {
        backgroundColor: colors.secondary, // Gold
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    buttonSecondary: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.secondary, // Gold Outline
    },
    buttonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    buttonTextPrimary: {
        color: colors.textMain, // Dark text on Gold button
    },
    buttonTextDestructive: {
        color: colors.textMain, // Dark text on Gold button
    },
    buttonTextSecondary: {
        color: colors.secondary, // Gold text for Cancel button on Dark BG
    },
});

export default UnifiedPopup;
