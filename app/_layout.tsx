import {
  Inter_400Regular,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import {
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/sora';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import i18n, { initI18n, LANGUAGE_KEY } from '@/services/i18n';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, loading } = useAuth();

  useEffect(() => {
    const applyDefaultLanguage = async () => {
      if (!user) return;
      try {
        const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
        if (!savedLang) {
          const defaultLang = user.role === 'cleaner' ? 'hi' : 'en';
          await AsyncStorage.setItem(LANGUAGE_KEY, defaultLang);
          await i18n.changeLanguage(defaultLang);
        }
      } catch {
        // best effort
      }
    };
    applyDefaultLanguage();
  }, [user]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(cleaner-tabs)" />
      <Stack.Screen name="(setup)" />
      <Stack.Screen name="cleaning-status" />
      <Stack.Screen name="rating" />
      <Stack.Screen name="complaint" />
      <Stack.Screen name="photos" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="schedule" />
      <Stack.Screen name="job/[id]" />
    </Stack>
  );
}

export default function Layout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
  });

  const [i18nInitialized, setI18nInitialized] = useState(false);

  useEffect(() => {
    initI18n().then(() => setI18nInitialized(true));
  }, []);

  useEffect(() => {
    if (fontsLoaded && i18nInitialized) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, i18nInitialized]);

  if (!fontsLoaded || !i18nInitialized) return null;

  return (
    <AuthProvider>
      <NotificationProvider>
        <RootNavigator />
        <StatusBar style="light" />
      </NotificationProvider>
    </AuthProvider>
  );
}
