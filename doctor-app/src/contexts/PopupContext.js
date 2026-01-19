import React, { createContext, useContext, useState, useCallback } from 'react';
import UnifiedPopup from '../components/UnifiedPopup';

const PopupContext = createContext();

export const PopupProvider = ({ children }) => {
    const [popupState, setPopupState] = useState({
        visible: false,
        title: '',
        message: '',
        actions: [],
    });

    /**
     * Shows a popup.
     * @param {string} title 
     * @param {string} message 
     * @param {Array<{text: string, style?: 'default'|'cancel', onPress?: () => void}>} actions 
     */
    const showPopup = useCallback((title, message, actions = []) => {
        setPopupState({
            visible: true,
            title,
            message,
            actions: actions.map(action => ({
                ...action,
                onPress: () => {
                    // Close popup first, then execute callback if exists
                    hidePopup();
                    if (action.onPress) {
                        action.onPress();
                    }
                }
            })),
        });
    }, []);

    const hidePopup = useCallback(() => {
        setPopupState(prev => ({ ...prev, visible: false }));
    }, []);

    return (
        <PopupContext.Provider value={{ showPopup, hidePopup }}>
            {children}
            <UnifiedPopup
                visible={popupState.visible}
                title={popupState.title}
                message={popupState.message}
                actions={popupState.actions}
                onClose={hidePopup}
            />
        </PopupContext.Provider>
    );
};

export const usePopup = () => {
    const context = useContext(PopupContext);
    if (!context) {
        throw new Error('usePopup must be used within a PopupProvider');
    }
    return context;
};
