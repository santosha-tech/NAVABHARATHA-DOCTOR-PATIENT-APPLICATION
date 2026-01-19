import React, { createContext, useContext } from 'react';
import { useUser } from './UserContext';
import translations from '../locales';

const LocalizationContext = createContext();

export const useLocalization = () => {
    const context = useContext(LocalizationContext);
    if (!context) {
        throw new Error('useLocalization must be used within LocalizationProvider');
    }
    return context;
};

export const LocalizationProvider = ({ children }) => {
    const { userData } = useUser();
    const currentLanguage = 'English';
    const currentTranslations = translations.English;

    const t = (key) => {
        return currentTranslations[key] || key;
    };

    return (
        <LocalizationContext.Provider value={{ t, currentLanguage }}>
            {children}
        </LocalizationContext.Provider>
    );
};
