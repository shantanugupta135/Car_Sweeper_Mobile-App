import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { lightColors as colors, fonts, lightShadow as shadow } from '@/constants/theme';

function tabIcon(name: keyof typeof MaterialCommunityIcons.glyphMap, outline: keyof typeof MaterialCommunityIcons.glyphMap) {
  const Icon = ({ color, focused }: { color: string; focused: boolean }) => (
    <MaterialCommunityIcons name={focused ? name : outline} size={24} color={color} />
  );
  Icon.displayName = 'TabIcon';
  return Icon;
}

export default function CleanerTabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.tasks'), tabBarIcon: tabIcon('clipboard-list', 'clipboard-list-outline') }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: t('tabs.history'), tabBarIcon: tabIcon('history', 'history') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('account', 'account-outline') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 24,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: 16,
    ...shadow.card,
  },
  item: { 
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 4,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11, marginTop: 0 },
});
