import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught Error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    resetError = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
    }

    render() {
        if (this.state.hasError) {
            return (
                <View style={styles.container}>
                    <ScrollView contentContainerStyle={styles.scroll}>
                        <Text style={styles.title}>Something went wrong</Text>
                        <Text style={styles.subtitle}>The app encountered a critical error on startup.</Text>
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{this.state.error?.toString()}</Text>
                        </View>
                        {this.state.errorInfo && (
                            <View style={styles.stackBox}>
                                <Text style={styles.stackTitle}>Stack Trace:</Text>
                                <Text style={styles.stackText}>
                                    {this.state.errorInfo.componentStack}
                                </Text>
                            </View>
                        )}
                        <TouchableOpacity style={styles.button} onPress={this.resetError}>
                            <Text style={styles.buttonText}>Try Again</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            );
        }

        return this.props.children;
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF5F5',
        paddingTop: 50,
        paddingHorizontal: 20,
    },
    scroll: {
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#C53030',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: '#2D3748',
        marginBottom: 20,
        textAlign: 'center',
    },
    errorBox: {
        backgroundColor: '#FFFFFF',
        padding: 15,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        width: '100%',
        marginBottom: 20,
    },
    errorText: {
        color: '#E53E3E',
        fontFamily: 'monospace',
    },
    stackBox: {
        backgroundColor: '#F0F0F0',
        padding: 10,
        borderRadius: 8,
        width: '100%',
        marginBottom: 20,
        maxHeight: 200,
    },
    stackTitle: {
        fontWeight: 'bold',
        marginBottom: 5,
        color: '#333',
    },
    stackText: {
        fontSize: 10,
        color: '#555',
        fontFamily: 'monospace',
    },
    button: {
        backgroundColor: '#C53030',
        paddingHorizontal: 30,
        paddingVertical: 12,
        borderRadius: 8,
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
});

export default ErrorBoundary;
