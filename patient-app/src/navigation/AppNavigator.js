import React, { useEffect, useState } from 'react'; // Added useState/useEffect
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native'; // For loading screen

import { navigationRef } from './RootNavigation'; // Import Ref
import { useUser } from '../context/UserContext'; // Import Context

import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';
import VerifyOtpScreen from '../screens/VerifyOtpScreen';
// import EditProfileScreen from '../screens/EditProfileScreen'; // Moving to Main stack if possible or keep global
import PatientDetailsScreen from '../screens/PatientDetailsScreen'; // Keeping accessible
import SavedPatientsScreen from '../screens/SavedPatientsScreen';
import BookTokenScreen from '../screens/BookTokenScreen';
import TokenConfirmationScreen from '../screens/TokenConfirmationScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import TermsConditionsScreen from '../screens/TermsConditionsScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import AboutAppScreen from '../screens/AboutAppScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import MainNavigator from './MainNavigator';
import { colors } from '../utils/colors'; // Ensure this exists or use hex

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    const { userData, isLoading } = useUser(); // Assume isLoading is added to Context

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#2196F3" />
            </View>
        );
    }

    return (
        <NavigationContainer ref={navigationRef}>
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                }}
            >
                {userData.isAuthenticated ? (
                    // Authenticated Stack
                    <>
                        <Stack.Screen name="Main" component={MainNavigator} />
                        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
                        <Stack.Screen name="SavedPatients" component={SavedPatientsScreen} />
                        <Stack.Screen name="PatientDetails" component={PatientDetailsScreen} />
                        <Stack.Screen name="BookToken" component={BookTokenScreen} />
                        <Stack.Screen name="TokenConfirmation" component={TokenConfirmationScreen} />
                        <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
                        <Stack.Screen name="TermsConditions" component={TermsConditionsScreen} />
                        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
                        <Stack.Screen name="AboutApp" component={AboutAppScreen} />
                    </>
                ) : (
                    // Auth Stack
                    <>
                        <Stack.Screen name="Welcome" component={WelcomeScreen} />
                        <Stack.Screen name="Login" component={LoginScreen} />
                        <Stack.Screen name="SignUp" component={SignUpScreen} />
                        <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
                        {/* Some screens might be needed in Auth flow too? For now keep strict */}
                        <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
                        <Stack.Screen name="TermsConditions" component={TermsConditionsScreen} />
                        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
                        <Stack.Screen name="AboutApp" component={AboutAppScreen} />
                    </>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
