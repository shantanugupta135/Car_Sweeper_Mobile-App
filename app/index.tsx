import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const ONBOARDED_KEY = 'carsglow_onboarded';

export default function Index() {
  const { user } = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDED_KEY).then((v) => setOnboarded(v === '1'));
  }, []);

  if (onboarded === null) return null;
  if (user) {
    if (user.role === 'cleaner') return <Redirect href="/(cleaner-tabs)" />;
    return <Redirect href="/(tabs)" />;
  }
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <Redirect href="/(auth)/login" />;
}
