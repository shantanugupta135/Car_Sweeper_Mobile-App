import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LANGUAGE_KEY = 'user_language';

const resources = {
  en: {
    translation: {
      profile: {
        title: 'Profile',
        subtitle: 'CarsGlow Partner',
        logout: 'Sign Out',
        languageLabel: 'App Language',
        todayActivity: "Today's Wash Activity",
        totalAssigned: 'Total Assigned',
        washed: 'Washed',
        pending: 'Pending',
      },
      cleanerTasks: {
        title: 'Morning Sweeps',
        subtitle: 'Active Tasks',
        statusDone: 'Completed',
        statusPending: 'Pending',
        societyLabel: 'Society',
        slotLabel: 'Slot',
        startWash: 'Start Wash',
        completeWash: 'Complete Wash',
      },
      ownerProfile: {
        title: 'Profile',
        logout: 'Log Out',
        languageLabel: 'Language Settings',
      }
    }
  },
  hi: {
    translation: {
      profile: {
        title: 'मेरी प्रोफाइल',
        subtitle: 'कार्सग्लो पार्टनर',
        logout: 'लॉग आउट',
        languageLabel: 'ऐप की भाषा',
        todayActivity: 'आज की धुलाई गतिविधि',
        totalAssigned: 'कुल कार्य',
        washed: 'धुला हुआ',
        pending: 'लंबित',
      },
      cleanerTasks: {
        title: 'सुबह की सफाई',
        subtitle: 'सक्रिय कार्य',
        statusDone: 'पूरा हुआ',
        statusPending: 'लंबित',
        societyLabel: 'सोसाइटी',
        slotLabel: 'स्लॉट',
        startWash: 'धुलाई शुरू करें',
        completeWash: 'धुलाई पूरी करें',
      },
      ownerProfile: {
        title: 'प्रोफ़ाइल',
        logout: 'लॉग आउट',
        languageLabel: 'भाषा सेटिंग्स',
      }
    }
  }
};

export const initI18n = async () => {
  const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
  await i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: savedLang || 'en',
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false
      }
    });
};

export default i18n;
