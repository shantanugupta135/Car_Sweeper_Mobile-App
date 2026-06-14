import React from 'react';
import { Pressable, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadow } from '@/constants/theme';

interface GradientCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function GradientCard({ children, onPress, style, accessibilityLabel }: GradientCardProps) {
  const content = (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.inner, style]}
    >
      {children}
    </LinearGradient>
  );

  if (!onPress) return <View style={styles.wrap}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, ...shadow.glow },
  inner: {
    borderRadius: radius.lg,
    padding: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.95 },
});
