import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '@/constants/theme';

export default function SetupLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: 'bold' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Complete Profile' }} />
    </Stack>
  );
}
