import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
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
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(0.96, { damping: 15, stiffness: 350 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 350 });
      }}
      style={disabled ? [styles.disabled] : null}
    >
      <Animated.View
        style={[
          styles.button,
          { borderColor: tone === 'danger' ? colors.dangerSoft : colors.borderWarm },
          animatedStyle,
        ]}
      >
        {icon ? <MaterialCommunityIcons name={icon} size={20} color={fg} /> : null}
        <Text style={[styles.label, { color: fg }]}>{title}</Text>
      </Animated.View>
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
  disabled: { opacity: 0.5 },
});
