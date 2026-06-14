import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, radius, shadow } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

function Body({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.shadow, style]}>
      <BlurView intensity={24} tint="dark" style={styles.blur}>
        <View style={styles.fill}>{children}</View>
      </BlurView>
    </View>
  );
}

export function Card({ children, onPress, style, accessibilityLabel }: CardProps) {
  if (!onPress) return <Body style={style}>{children}</Body>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Body style={style}>{children}</Body>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: radius.lg, ...shadow.card },
  blur: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fill: { backgroundColor: colors.glass, padding: 16 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
