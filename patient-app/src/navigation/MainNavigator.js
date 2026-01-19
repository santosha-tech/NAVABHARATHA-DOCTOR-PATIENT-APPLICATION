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

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
    const { t } = useLocalization();
    const { activeTokensCount, unreadNotificationsCount } = useUser();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: 'gray',
                tabBarStyle: {
                    height: 80,
                    paddingBottom: 15,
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
