import React from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, TouchableWithoutFeedback, Animated } from 'react-native';
import { colors } from '../utils/colors';

export default function CustomAlert({
    visible,
    title,
    message,
    onClose,
    buttons = [], // [{ text, style: 'cancel' | 'destructive' | 'default', onPress }]
    icon // Optional icon component
}) {
    const [fadeAnim] = React.useState(new Animated.Value(0));

    React.useEffect(() => {
        if (visible) {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }).start();
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <Modal
            animationType="none"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Animated.View style={[styles.dialog, { opacity: fadeAnim, transform: [{ scale: fadeAnim }] }]}>

                    {icon && <View style={styles.iconContainer}>{icon}</View>}

                    <Text style={styles.title}>{title}</Text>
                    {message ? <Text style={styles.message}>{message}</Text> : null}

                    <View style={styles.buttonContainer}>
                        {buttons.map((btn, index) => {
                            const isPrimary = btn.style !== 'cancel';
                            const isDestructive = btn.style === 'destructive';

                            return (
                                <TouchableOpacity
                                    key={index}
                                    style={[
                                        styles.button,
                                        isPrimary ? styles.primaryButton : styles.secondaryButton,
                                        isDestructive && styles.destructiveButton
                                    ]}
                                    onPress={() => {
                                        if (btn.onPress) btn.onPress();
                                        else onClose();
                                    }}
                                >
                                    <Text style={[
                                        styles.buttonText,
                                        isPrimary ? styles.primaryButtonText : styles.secondaryButtonText,
                                        isDestructive && styles.primaryButtonText
                                    ]}>
                                        {btn.text}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    dialog: {
        backgroundColor: colors.primary, // Deep Teal (Theme)
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 10,
    },
    iconContainer: {
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textWhite, // White text
        textAlign: 'center',
        marginBottom: 8,
    },
    message: {
        fontSize: 16,
        color: colors.lightPrimary, // Light Teal text
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        width: '100%',
        gap: 12, // Gap for modern spacing support
        flexWrap: 'wrap-reverse' // Ensure stack on small screens if needed
    },
    button: {
        flex: 1,
        minWidth: 100,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButton: {
        backgroundColor: colors.secondary, // Gold
        elevation: 2,
    },
    destructiveButton: {
        backgroundColor: '#FFB700', // Gold (User Request)
    },
    secondaryButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.secondary, // Gold border
    },
    primaryButtonText: {
        color: colors.textMain, // Dark Teal text on Gold
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryButtonText: {
        color: colors.secondary, // Gold text
        fontSize: 16,
        fontWeight: '600',
    },
});
