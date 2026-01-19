import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useDoctorAuth } from './DoctorAuthContext';
import { API_BASE_URL } from '../api';

const AlertsContext = createContext();

export const useAlerts = () => {
    const context = useContext(AlertsContext);
    if (!context) {
        throw new Error('useAlerts must be used within AlertsProvider');
    }
    return context;
};

export const AlertsProvider = ({ children }) => {
    const { doctor } = useDoctorAuth();
    const [notifications, setNotifications] = useState([]);

    // Calculate unread count
    const unreadCount = notifications.filter(n => !n.isRead).length;

    // Fetch Notifications
    const fetchNotifications = useCallback(async () => {
        if (!doctor?.doctorId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/${doctor.doctorId}`);
            const data = await response.json();
            if (data.status === 'success') {
                const mapped = data.notifications.map(n => ({
                    id: n.Id,
                    title: n.Title,
                    message: n.Message,
                    type: n.Type?.toLowerCase() || 'info',
                    isRead: n.IsRead,
                    // Store raw date string, format in component
                    time: n.CreatedAt || new Date().toISOString(),
                    // Add UI props
                    icon: getIcon(n.Type),
                    color: getColor(n.Type)
                }));

                setNotifications(prev => {
                    // Check for new notifications to show toast
                    if (prev.length > 0 && mapped.length > 0) {
                        const newNotifs = mapped.filter(m =>
                            !prev.some(n => n.id === m.id)
                        );

                        // Show toast for the newest notification
                        if (newNotifs.length > 0) {
                            const newest = newNotifs[0];
                            // Use a timeout to avoid strict-mode double toast issues, or just show it
                            // checks if strict mode is causing double fires, but basic logic holds
                            showToast(newest.title, newest.message, newest.type);
                        }
                    }
                    return mapped;
                });
            }
        } catch (error) {
            console.error("Error fetching notifications:", error);
        }
    }, [doctor?.doctorId]);

    const getIcon = (type) => {
        switch (type?.toLowerCase()) {
            case 'success': return '✅';
            case 'warning': return '⚠️';
            case 'error': return '❌';
            default: return 'ℹ️';
        }
    };

    const getColor = (type) => {
        switch (type?.toLowerCase()) {
            case 'success': return '#48BB78';
            case 'warning': return '#ECC94B';
            case 'error': return '#F56565';
            default: return '#4299E1';
        }
    };

    // Initial Fetch & Interval
    useEffect(() => {
        fetchNotifications();

        // Optional: Poll every 30 seconds
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const markAsRead = async (notificationId) => {
        // Optimistic update
        setNotifications(notifications.map(n =>
            n.id === notificationId
                ? { ...n, isRead: true }
                : n
        ));

        if (!doctor?.doctorId) return;

        try {
            await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/mark-read`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctorId: doctor.doctorId,
                    notificationId
                })
            });
        } catch (error) {
            console.error("Error marking read:", error);
        }
    };

    const markAllAsRead = async () => {
        // Optimistic update
        setNotifications(notifications.map(n => ({ ...n, isRead: true })));

        if (!doctor?.doctorId) return;

        try {
            await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/mark-read`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctorId: doctor.doctorId,
                    notificationId: null
                })
            });
        } catch (error) {
            console.error("Error marking all read:", error);
        }
    };

    // Delete single notification
    const deleteNotification = async (notificationId) => {
        // Optimistic update
        setNotifications(prev => prev.filter(n => n.id !== notificationId));

        try {
            await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/${notificationId}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error("Error deleting notification:", error);
        }
    };

    // Clear all notifications
    const clearAllNotifications = async () => {
        // Optimistic update
        setNotifications([]);

        if (!doctor?.doctorId) return;

        try {
            await fetch(`${API_BASE_URL}/api/navabharath/doctor/notifications/clear/${doctor.doctorId}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error("Error clearing notifications:", error);
        }
    };

    const addNotification = (notification) => {
        // This is mainly for local/optimistic additions if needed
        const newNotification = {
            id: Date.now(),
            time: 'Just now',
            isRead: false,
            ...notification
        };
        setNotifications(prev => [newNotification, ...prev]);

        // Trigger Toast automatically
        showToast(notification.title || 'New Notification', notification.message, notification.type || 'info');
    };

    const [broadcasts, setBroadcasts] = useState([]);

    const addBroadcast = (newBroadcast) => {
        setBroadcasts(prev => [newBroadcast, ...prev]);
    };

    // Toast State
    const [toast, setToast] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info'
    });

    const showToast = (title, message, type = 'info') => {
        setToast({ visible: true, title, message, type });
    };

    const hideToast = () => {
        setToast(prev => ({ ...prev, visible: false }));
    };

    const deleteBroadcast = (id) => {
        setBroadcasts(prev => prev.filter(item => item.id !== id));
    };

    // Refresh function exposed to screens
    const refreshNotifications = fetchNotifications;

    const value = {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        addNotification,
        broadcasts,
        addBroadcast,
        deleteBroadcast,
        toast,
        showToast,
        hideToast,
        refreshNotifications
    };

    return (
        <AlertsContext.Provider value={value}>
            {children}
        </AlertsContext.Provider>
    );
};

export default AlertsContext;
