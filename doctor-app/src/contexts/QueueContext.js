import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useDoctorAuth } from './DoctorAuthContext';
import { getDoctorQueue } from '../api';

const QueueContext = createContext();

export const useQueue = () => {
    const context = useContext(QueueContext);
    if (!context) {
        throw new Error('useQueue must be used within QueueProvider');
    }
    return context;
};

export const QueueProvider = ({ children }) => {
    const { doctor } = useDoctorAuth();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(false);

    // Fetch Queue Data
    const fetchQueue = useCallback(async () => {
        if (!doctor?.doctorId) return;

        try {
            const today = new Date().toISOString().split('T')[0];
            const queueData = await getDoctorQueue(doctor.doctorId, today);

            // Transform API data to context format if needed
            // API returns: { TokenId, TokenNumber, Status, DisplayName, ... }
            // Context expects: { id, name, tokenNo, status, ... }
            const formattedPatients = queueData.map(item => ({
                id: item.TokenId,
                name: item.DisplayName || 'Unknown',
                tokenNo: item.TokenNumber,
                phone: item.DisplayPhone,
                status: item.Status, // 'Booked', 'InRoom', 'Completed', 'Cancelled'
                // Map status to UI colors if needed, or handle in component
                statusColor: item.Status === 'Completed' ? '#C6F6D5' : '#FEFCBF',
                statusTextColor: item.Status === 'Completed' ? '#22543D' : '#744210'
            }));

            setPatients(formattedPatients);
        } catch (error) {
            console.error("Error fetching queue:", error);
        }
    }, [doctor?.doctorId]);

    // Initial Fetch & Poll
    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, [fetchQueue]);


    // Calculate counts based on status
    // Note: API status might differ from local constants. Adjust as needed.
    // 'Booked' usually means Waiting. 'InRoom' is serving. 
    const waitingCount = patients.filter(p => p.status === 'Booked' || p.status === 'Waiting').length;
    const arrivedCount = patients.filter(p => p.status === 'Arrived').length;
    const completedCount = patients.filter(p => p.status === 'Completed' || p.status === 'Done').length;
    const cancelledCount = patients.filter(p => p.status === 'Cancelled').length;
    const allCount = patients.length;

    const value = {
        patients,
        waitingCount,
        arrivedCount,
        completedCount,
        cancelledCount,
        allCount,
        refreshQueue: fetchQueue
    };

    return (
        <QueueContext.Provider value={value}>
            {children}
        </QueueContext.Provider>
    );
};

export default QueueContext;
