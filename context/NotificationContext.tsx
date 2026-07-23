import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useAuth } from './AuthContext';
import { authService } from '@/services';


interface NotificationContextType {
  expoPushToken: string;
  registerNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [expoPushToken, setExpoPushToken] = useState('');
  const { user } = useAuth();
  const router = useRouter();
  const responseListener = useRef<any>(null);

  const registerNotifications = async () => {
    if (!Device.isDevice) {
      console.warn('Physical device required for Push Notifications. Mocking local notifications.');
      return;
    }

    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        setExpoPushToken(token);
        // If logged in, save push token to the backend
        if (user?.id) {
          await authService.registerPushToken(token);
        }
      }
    } catch (error) {
      console.error('Error registering notifications:', error);
    }
  };

  // Configure foreground notification handler on mount
  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      } as any),
    });
  }, []);

  // Register on mount / authentication state change
  useEffect(() => {
    if (user?.id) {
      registerNotifications();
    }
  }, [user?.id]);

  // Set up click/response listeners
  useEffect(() => {
    // Listen for notification taps (when app is in background or closed)
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any;
      const notificationType = data?.type || response.notification.request.content.categoryIdentifier;
      
      const isCleaner = user?.role === 'cleaner';

      if (notificationType === 'photos' && data?.serviceId) {
        router.push({ pathname: '/photos', params: { serviceId: data.serviceId } });
      } else if (notificationType === 'billing') {
        if (!isCleaner) {
          router.push('/(tabs)/plans');
        }
      } else if (notificationType === 'arrival' || notificationType === 'completed') {
        router.push(isCleaner ? '/(cleaner-tabs)/history' : '/(tabs)/history');
      } else {
        router.push('/notifications');
      }
    });

    return () => {
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [user, router]);

  return (
    <NotificationContext.Provider value={{ expoPushToken, registerNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

// Helper to request permissions and fetch push tokens
async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('carsglow-alerts', {
      name: 'CarsGlow Notifications',
      description: 'Alerts for wash schedules, arrivals, and billing updates.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1E7A32',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync() as any;
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync() as any;
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Permission for push notifications not granted!');
    return;
  }

  try {
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (projectId) {
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
        token = tokenData.data;
      } catch (tokenError: any) {
        console.warn('Failed to get remote Expo push token (non-fatal dev fallback):', tokenError?.message || tokenError);
        token = `ExponentPushToken[dev-mock-${Date.now()}]`;
      }
    } else {
      console.warn('Project ID not found in Expo config. Using dev fallback push token.');
      token = `ExponentPushToken[dev-mock-${Date.now()}]`;
    }
  } catch (err: any) {
    console.warn('Push notification setup skipped:', err?.message || err);
  }

  return token;
}
