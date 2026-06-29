import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { OnboardingSlide } from '@/components/OnboardingSlide';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, radius } from '@/constants/theme';

const SLIDES = [
  {
    icon: 'shield-check' as const,
    title: 'Verified Cleaners You Can Trust',
    body: 'Every CarsGlow partner is background-verified, trained, and carries an ID badge. The same professional, every day.',
  },
  {
    icon: 'map-marker-radius' as const,
    title: 'Track Every Wash, Live',
    body: 'Watch progress in real time and get before & after photos of every clean — right on your phone.',
  },
  {
    icon: 'car-wash' as const,
    title: 'Daily Shine, At Your Doorstep',
    body: 'Plans from ₹499/month. Your car cleaned every morning in your society parking, before you even wake up.',
  },
];

const ONBOARDED_KEY = 'carsglow_onboarded';

export default function Onboarding() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const last = page === SLIDES.length - 1;

  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDED_KEY, '1');
    router.replace('/(auth)/login');
  };

  const next = () => {
    if (last) {
      finish();
    } else {
      scrollRef.current?.scrollTo({ x: width * (page + 1), animated: true });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>CarsGlow</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip onboarding" onPress={finish} hitSlop={8}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={styles.flex}
      >
        {SLIDES.map((s, i) => (
          <OnboardingSlide
            key={s.title}
            index={i}
            scrollX={scrollX}
            icon={s.icon}
            title={s.title}
            body={s.body}
          />
        ))}
      </Animated.ScrollView>
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.cta}>
        <PrimaryButton title={last ? 'Get Started' : 'Next'} onPress={next} icon={last ? 'arrow-right' : undefined} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  brand: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.primary },
  skip: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted, padding: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.borderWarm },
  dotActive: { width: 24, backgroundColor: colors.primary },
  cta: { paddingHorizontal: 20, paddingBottom: 16 },
});
