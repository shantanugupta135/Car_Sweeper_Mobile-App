import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { cancelAnimation, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number; // 0..100
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
  onCard?: boolean; // true when rendered on a gradient/colored background
}

export function ProgressRing({
  progress,
  size = 100,
  strokeWidth = 6,
  label,
  sublabel,
  color = colors.primary,
  onCard = false,
}: ProgressRingProps) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const animated = useSharedValue(0);

  useEffect(() => {
    animated.value = withTiming(progress, { duration: 600 });
    return () => cancelAnimation(animated);
  }, [progress, animated]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value / 100),
  }));

  const track = onCard ? 'rgba(255,255,255,0.3)' : colors.primarySoft;
  const stroke = onCard ? '#FFFFFF' : color;
  const textColor = onCard ? '#FFFFFF' : colors.text;

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityLabel={`Progress ${Math.round(progress)} percent${sublabel ? `, ${sublabel}` : ''}`}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={strokeWidth} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.label, { color: textColor, fontSize: size / 5 }]}>{label ?? `${Math.round(progress)}%`}</Text>
        {sublabel ? <Text style={[styles.sublabel, { color: textColor }]}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.extraBold, fontVariant: ['tabular-nums'] },
  sublabel: { fontFamily: fonts.regular, fontSize: 11, opacity: 0.85 },
});
