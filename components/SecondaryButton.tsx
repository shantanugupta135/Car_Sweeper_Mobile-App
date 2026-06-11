import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'danger';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function SecondaryButton({ title, onPress, disabled, tone = 'primary', icon }: SecondaryButtonProps) {
  const fg = tone === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { borderColor: tone === 'danger' ? colors.dangerSoft : colors.borderWarm },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={20} color={fg} /> : null}
      <Text style={[styles.label, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.full,
    borderWidth: 1.5,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
  },
  label: { fontFamily: fonts.bold, fontSize: 16 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  disabled: { opacity: 0.5 },
});
