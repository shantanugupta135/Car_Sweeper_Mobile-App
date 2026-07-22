import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, lightColors, fonts, radius } from '@/constants/theme';

export function NotificationBell({ unread, onPress, theme = 'dark' }: { unread: number; onPress: () => void; theme?: 'dark' | 'light' }) {
  const currentColors = theme === 'light' ? lightColors : colors;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: currentColors.card, borderColor: currentColors.border },
        pressed && styles.pressed
      ]}
      hitSlop={8}
    >
      <MaterialCommunityIcons name="bell-outline" size={22} color={currentColors.text} />
      {unread > 0 && (
        <View style={[styles.badge, { backgroundColor: currentColors.danger }]}>
          <Text style={[styles.badgeText, { color: currentColors.onPrimary }]}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.85 },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 9 },
});
