import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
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
  pulsing?: boolean;
}

export function ProgressRing({
  progress,
  size = 100,
  strokeWidth = 6,
  label,
  sublabel,
  color = colors.primary,
  onCard = false,
  pulsing = false,
}: ProgressRingProps) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const animated = useSharedValue(0);
  const glowOpacity = useSharedValue(0.15);

  useEffect(() => {
    animated.value = withTiming(progress, { duration: 800, easing: Easing.out(Easing.cubic) });
    return () => cancelAnimation(animated);
  }, [progress, animated]);

  useEffect(() => {
    if (pulsing) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.5, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.15, { duration: 1200, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      glowOpacity.value = 0.15;
    }
  }, [pulsing, glowOpacity]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value / 100),
  }));

  const glowProps = useAnimatedProps(() => ({
    strokeOpacity: pulsing ? glowOpacity.value : 0,
    strokeWidth: strokeWidth + 4,
    strokeDashoffset: circumference * (1 - animated.value / 100),
  }));

  const tipProps = useAnimatedProps(() => {
    const angle = (animated.value / 100) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    return {
      cx: size / 2 + r * Math.cos(rad),
      cy: size / 2 + r * Math.sin(rad),
      opacity: animated.value > 0 ? 1 : 0,
    };
  });

  const track = onCard ? 'rgba(255,255,255,0.12)' : colors.border;
  const stroke = onCard ? colors.primary : color;
  const textColor = colors.text;

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityLabel={`Progress ${Math.round(progress)} percent${sublabel ? `, ${sublabel}` : ''}`}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={strokeWidth} fill="none" />
        {pulsing && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            animatedProps={glowProps}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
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
        <AnimatedCircle
          animatedProps={tipProps}
          r={strokeWidth / 2 + 1}
          fill={onCard ? '#FFFFFF' : stroke}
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
