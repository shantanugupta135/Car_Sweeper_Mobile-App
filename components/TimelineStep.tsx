import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  withRepeat,
  withTiming,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import { colors, fonts, radius } from '@/constants/theme';

interface TimelineStepProps {
  label: string;
  time: string;
  done: boolean;
  active?: boolean;
  last?: boolean;
  entering?: any;
}

export function TimelineStep({ label, time, done, active = false, last, entering }: TimelineStepProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (active) {
      pulse.value = 0;
      pulse.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.bezier(0.25, 1, 0.5, 1) }),
        -1,
        false
      );
    } else {
      pulse.value = 0;
    }
  }, [active, pulse]);

  const activeRingStyle = useAnimatedStyle(() => ({
    opacity: active ? (1 - pulse.value) * 0.6 : 0,
    transform: [{ scale: 1 + pulse.value * 0.8 }],
  }));

  return (
    <Animated.View entering={entering} style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
          {active && <Animated.View style={[styles.pulseRing, activeRingStyle]} />}
          {done ? (
            <MaterialCommunityIcons name="check" size={12} color={colors.onPrimary} />
          ) : active ? (
            <View style={styles.dotInnerActive} />
          ) : (
            <View style={styles.dotInner} />
          )}
        </View>
        {!last && <View style={[styles.line, done && styles.lineDone]} />}
      </View>
      <View style={styles.body}>
        <Text style={[styles.label, (done || active) && styles.labelDone]}>{label}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rail: { alignItems: 'center', width: 24 },
  dot: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dotDone: { backgroundColor: colors.primary },
  dotActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: 1,
  },
  dotInner: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.textMuted },
  dotInnerActive: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.primary },
  pulseRing: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  line: { width: 2, flex: 1, minHeight: 28, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.primary },
  body: { marginLeft: 12, paddingBottom: 24 },
  label: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted },
  labelDone: { color: colors.text },
  time: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
