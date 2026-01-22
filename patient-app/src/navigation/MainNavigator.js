import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import MyTokensScreen from '../screens/MyTokensScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../utils/colors';
// We can use Ionicons from @expo/vector-icons which comes with Expo
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useLocalization } from '../context/LocalizationContext';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
    const { t } = useLocalization();
    const { activeTokensCount, unreadNotificationsCount } = useUser();
    const insets = useSafeAreaInsets();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: 'gray',
                tabBarStyle: {
                    height: 60 + Math.max(insets.bottom, 10), // Dynamically adjust height
                    paddingBottom: Math.max(insets.bottom, 10),
                    paddingTop: 10,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    paddingBottom: 5,
                },
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName;

                    if (route.name === 'Home') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'MyTokens') {
                        iconName = focused ? 'calendar' : 'calendar-outline';
                    } else if (route.name === 'Notifications') {
                        iconName = focused ? 'notifications' : 'notifications-outline';
                    } else if (route.name === 'Profile') {
                        iconName = focused ? 'person' : 'person-outline';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home') }} />
            <Tab.Screen
                name="MyTokens"
                component={MyTokensScreen}
                options={{
                    title: 'Appointments',
                    tabBarBadge: activeTokensCount > 0 ? activeTokensCount : null
                }}
            />
            <Tab.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{
                    title: t('notificationsTab'),
                    tabBarBadge: unreadNotificationsCount > 0 ? unreadNotificationsCount : null
                }}
            />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('profileTab') }} />
        </Tab.Navigator>
    );
}
