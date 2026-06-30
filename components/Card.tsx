import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, lightColors, shadow, lightShadow, radius } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  entering?: any;
  theme?: 'dark' | 'light';
}

export function Card({ children, onPress, style, accessibilityLabel, entering, theme = 'dark' }: CardProps) {
  const scale = useSharedValue(1);
  const currentColors = theme === 'light' ? lightColors : colors;
  const currentShadow = theme === 'light' ? lightShadow : shadow;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardStyles = [
    styles.card,
    {
      backgroundColor: currentColors.surface,
      borderColor: currentColors.border,
      ...currentShadow.card,
    },
    style,
  ];

  if (!onPress) return <Animated.View entering={entering} style={cardStyles}>{children}</Animated.View>;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.98, { damping: 25, stiffness: 350 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 25, stiffness: 350 });
      }}
      entering={entering}
      style={[cardStyles, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 16,
  },
});
