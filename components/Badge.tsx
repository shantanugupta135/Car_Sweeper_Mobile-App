import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import { fonts, radius, toneColors, type Tone } from '@/constants/theme';

interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  pulse?: boolean;
}

export function Badge({ label, tone = 'neutral', icon, pulse }: BadgeProps) {
  const { fg, bg } = toneColors[tone];
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    if (pulse) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.4, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      opacity.value = 1;
    }
  }, [pulse, opacity]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 0.8 + opacity.value * 0.4 }],
  }));

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {pulse ? (
        <Animated.View style={[styles.pulseDot, { backgroundColor: fg }, dotStyle]} />
      ) : icon ? (
        <MaterialCommunityIcons name={icon} size={12} color={fg} />
      ) : null}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
});
