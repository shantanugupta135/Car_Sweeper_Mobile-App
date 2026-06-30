import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, fonts, radius, shadow } from '@/constants/theme';

function tabIcon(name: keyof typeof MaterialCommunityIcons.glyphMap, outline: keyof typeof MaterialCommunityIcons.glyphMap) {
  const Icon = ({ color, focused }: { color: string; focused: boolean }) => (
    <MaterialCommunityIcons name={focused ? name : outline} size={24} color={color} />
  );
  Icon.displayName = 'TabIcon';
  return Icon;
}

export default function TabLayout() {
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
        options={{ title: t('tabs.home'), tabBarIcon: tabIcon('home-variant', 'home-variant-outline') }}
      />
      <Tabs.Screen
        name="plans"
        options={{ title: t('tabs.plans'), tabBarIcon: tabIcon('shield-star', 'shield-star-outline') }}
      />
      <Tabs.Screen
        name="add-car"
        options={{
          title: '',
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <View style={styles.centerWrapper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add vehicle"
                onPress={props.onPress as never}
                style={({ pressed }) => [styles.centerButton, pressed && styles.centerPressed]}
              >
                <MaterialCommunityIcons name="plus" size={30} color={colors.onPrimary} />
              </Pressable>
            </View>
          ),
        }}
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
  centerWrapper: { flex: 1, alignItems: 'center' },
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadow.glow,
  },
  centerPressed: { transform: [{ scale: 0.94 }] },
});
