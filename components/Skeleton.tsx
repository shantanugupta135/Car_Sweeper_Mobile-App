import React, { useEffect, useRef } from 'react';
import { Animated, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/constants/theme';

interface SkeletonProps {
  height: number;
  width?: DimensionValue;
  round?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ height, width = '100%', round = radius.md, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ height, width, borderRadius: round, backgroundColor: colors.primarySoft, opacity, marginBottom: 12 }, style]}
    />
  );
}
