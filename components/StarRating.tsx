import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence, withDelay } from 'react-native-reanimated';
import { colors } from '@/constants/theme';

interface StarRatingProps {
  value: number;
  onChange?: (stars: number) => void;
  size?: number;
}

interface StarItemProps {
  star: number;
  filled: boolean;
  size: number;
  onChange?: (stars: number) => void;
}

function StarItem({ star, filled, size, onChange }: StarItemProps) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (filled) {
      scale.value = withDelay(
        (star - 1) * 30,
        withSequence(
          withSpring(1.15, { damping: 18, stiffness: 300 }),
          withSpring(1, { damping: 18, stiffness: 250 })
        )
      );
    } else {
      scale.value = withSpring(1, { damping: 20, stiffness: 250 });
    }
  }, [filled, star, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const icon = (
    <MaterialCommunityIcons
      name={filled ? 'star' : 'star-outline'}
      size={size}
      color={filled ? colors.gold : colors.textMuted}
    />
  );

  if (!onChange) {
    return <Animated.View style={animatedStyle}>{icon}</Animated.View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rate ${star} star${star > 1 ? 's' : ''}`}
      onPress={() => {
        scale.value = withSequence(
          withSpring(1.2, { damping: 16, stiffness: 350 }),
          withSpring(1, { damping: 16, stiffness: 250 })
        );
        onChange(star);
      }}
      hitSlop={6}
    >
      <Animated.View style={animatedStyle}>{icon}</Animated.View>
    </Pressable>
  );
}

export function StarRating({ value, onChange, size = 20 }: StarRatingProps) {
  return (
    <View style={styles.row} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <StarItem
          key={star}
          star={star}
          filled={star <= value}
          size={size}
          onChange={onChange}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
});
