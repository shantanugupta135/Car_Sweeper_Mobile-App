import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useSharedValue, withTiming, withDelay, useAnimatedStyle } from 'react-native-reanimated';

/**
 * Entrance animation (fade + slide up) that respects the OS "reduce motion" setting.
 * Returns an animated style to spread onto an Animated.View.
 */
export function useReveal(delay = 0) {
  const v = useSharedValue(0);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
  }, []);

  useEffect(() => {
    v.value = reduce ? 1 : withDelay(delay, withTiming(1, { duration: 280 }));
  }, [reduce, delay, v]);

  return useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * 10 }],
  }));
}
