import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { colors, fonts, radius, shadow } from '@/constants/theme';

function tabIcon(name: keyof typeof MaterialCommunityIcons.glyphMap, outline: keyof typeof MaterialCommunityIcons.glyphMap) {
  const Icon = ({ color, focused }: { color: string; focused: boolean }) => (
    <MaterialCommunityIcons name={focused ? name : outline} size={24} color={color} />
  );
  Icon.displayName = 'TabIcon';
  return Icon;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: styles.label,
        tabBarBackground: () => (
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: tabIcon('home-variant', 'home-variant-outline') }}
      />
      <Tabs.Screen
        name="plans"
        options={{ title: 'Plans', tabBarIcon: tabIcon('shield-star', 'shield-star-outline') }}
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
        options={{ title: 'History', tabBarIcon: tabIcon('history', 'history') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: tabIcon('account', 'account-outline') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    height: 72,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(10,14,18,0.6)',
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11 },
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
