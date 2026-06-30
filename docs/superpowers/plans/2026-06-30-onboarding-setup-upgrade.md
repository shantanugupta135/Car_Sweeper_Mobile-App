# Premium Onboarding and Setup Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the onboarding presentation and complete-profile setup flow into a premium, industry-standard experience.

**Architecture:** We will use React Native Reanimated to interpolate `scrollX` for morphing dots and background glow positioning. We will construct native UI illustrations (cards, paths, badges) in `OnboardingSlide.tsx`. We will implement a visual step bar, card-based vehicle type selector, and a styled physical license plate input container in `app/(setup)/index.tsx`.

**Tech Stack:** React Native, Expo Router, Reanimated, Expo LinearGradient.

## Global Constraints

- **Theme preservation**: Maintain the dark green theme for the owner onboarding/setup flow.
- **TDD/Verification**: Ensure all changes are validated with compile and linter passes.

---

### Task 1: Add Dynamic Glows and Animated Indicators in Onboarding

**Files:**
- Modify: [app/onboarding.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/onboarding.tsx)

- [ ] **Step 1: Update onboarding layout for backdrop glows and animated page indicators**
  Modify [app/onboarding.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/onboarding.tsx). Import `LinearGradient` from `expo-linear-gradient` and Reanimated helper functions to build smooth indicator morphing based on `scrollX`.
  Replace [app/onboarding.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/onboarding.tsx) with:

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedScrollHandler, useSharedValue, useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { OnboardingSlide } from '@/components/OnboardingSlide';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, radius } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';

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

  // Dynamic Background Glow Blobs
  const glowStyle1 = useAnimatedStyle(() => {
    const translateX = interpolate(scrollX.value, [0, width, width * 2], [-50, 80, -30], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, [0, width, width * 2], [10, -60, 40], Extrapolation.CLAMP);
    return { transform: [{ translateX }, { translateY }] };
  });

  const glowStyle2 = useAnimatedStyle(() => {
    const translateX = interpolate(scrollX.value, [0, width, width * 2], [120, -10, 160], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, [0, width, width * 2], [200, 300, 180], Extrapolation.CLAMP);
    return { transform: [{ translateX }, { translateY }] };
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* Background Glow Backdrop */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <Animated.View style={[styles.glowBlob, styles.glow1, glowStyle1]} />
        <Animated.View style={[styles.glowBlob, styles.glow2, glowStyle2]} />
      </View>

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

      {/* Animated Indicators */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => {
          const dotStyle = useAnimatedStyle(() => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP);
            const opacity = interpolate(scrollX.value, inputRange, [0.4, 1, 0.4], Extrapolation.CLAMP);
            return { width: dotWidth, opacity };
          });
          return <Animated.View key={i} style={[styles.dot, dotStyle]} />;
        })}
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
  dot: { height: 8, borderRadius: radius.full, backgroundColor: colors.primary },
  cta: { paddingHorizontal: 20, paddingBottom: 16 },
  glowBlob: { position: 'absolute', width: 250, height: 250, borderRadius: 125, opacity: 0.15 },
  glow1: { backgroundColor: colors.primary, top: 40 },
  glow2: { backgroundColor: colors.accent, top: 200 },
});
```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: add dynamic background glows and animated dot indicators to onboarding"`

---

### Task 2: Build Abstract Visual Cards in Onboarding Slide

**Files:**
- Modify: [components/OnboardingSlide.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/OnboardingSlide.tsx)

- [ ] **Step 1: Replace placeholder icon with premium abstract layouts**
  Modify [components/OnboardingSlide.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/OnboardingSlide.tsx). Replace the simple `styles.iconWrap` with specific layouts for slides 1, 2, and 3 using styled cards, paths, ticks, and map details.
  Replace [components/OnboardingSlide.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/components/OnboardingSlide.tsx) with:

```tsx
import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, interpolate, Extrapolation, SharedValue } from 'react-native-reanimated';
import { colors, fonts, radius } from '@/constants/theme';

interface OnboardingSlideProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
  index: number;
  scrollX: SharedValue<number>;
}

export function OnboardingSlide({ title, body, index, scrollX }: OnboardingSlideProps) {
  const { width } = useWindowDimensions();

  const animatedGraphicStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const scale = interpolate(scrollX.value, inputRange, [0.8, 1, 0.8], Extrapolation.CLAMP);
    const rotate = interpolate(scrollX.value, inputRange, [-8, 0, 8], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, inputRange, [20, 0, 20], Extrapolation.CLAMP);
    return {
      opacity: interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP),
      transform: [{ scale }, { rotate: `${rotate}deg` }, { translateY }],
    };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      opacity: interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(scrollX.value, inputRange, [15, 0, 15], Extrapolation.CLAMP) }],
    };
  });

  // Render abstract vector-like UI graphics natively
  const renderGraphic = () => {
    switch (index) {
      case 0:
        // Verified Cleaners Card
        return (
          <View style={styles.cardContainer}>
            <View style={styles.idCard}>
              <View style={styles.idCardHeader}>
                <View style={styles.idAvatar} />
                <View style={styles.idLines}>
                  <View style={[styles.line, { width: 50 }]} />
                  <View style={[styles.line, { width: 70, marginTop: 4 }]} />
                </View>
              </View>
              <View style={styles.badgeBanner}>
                <MaterialCommunityIcons name="shield-check" size={16} color={colors.onPrimary} />
                <Text style={styles.badgeText}>Verified Partner</Text>
              </View>
            </View>
            <View style={styles.avatarRing} />
          </View>
        );
      case 1:
        // Track Live Route Card
        return (
          <View style={styles.cardContainer}>
            <View style={styles.mapCard}>
              {/* Route line */}
              <View style={styles.routePath} />
              <View style={[styles.routeDot, { top: 30, left: 30, backgroundColor: colors.accent }]} />
              <View style={[styles.routeDot, { bottom: 30, right: 30, backgroundColor: colors.primary }]} />
              <MaterialCommunityIcons 
                name="car-sports" 
                size={28} 
                color={colors.primary} 
                style={styles.carMarker} 
              />
            </View>
          </View>
        );
      case 2:
      default:
        // Daily Shine Dashboard Card
        return (
          <View style={styles.cardContainer}>
            <View style={styles.shineCard}>
              <MaterialCommunityIcons name="car-clean" size={54} color={colors.accent} />
              <View style={styles.shineStars}>
                <MaterialCommunityIcons name="star-four-points" size={14} color="#FFD700" style={{ position: 'absolute', top: -10, left: -10 }} />
                <MaterialCommunityIcons name="star-four-points" size={20} color="#FFD700" style={{ position: 'absolute', bottom: -12, right: -12 }} />
              </View>
              <Text style={styles.shineCardText}>Plan Selected: ₹499/mo</Text>
            </View>
          </View>
        );
    }
  };

  return (
    <View style={[styles.slide, { width }]}>
      <Animated.View style={[styles.graphicWrap, animatedGraphicStyle]}>
        {renderGraphic()}
      </Animated.View>
      <Animated.View style={[styles.textWrap, animatedTextStyle]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  graphicWrap: { width: '100%', height: 180, justifyContent: 'center', alignItems: 'center', marginBottom: 40 },
  cardContainer: { width: 220, height: 150, justifyContent: 'center', alignItems: 'center' },
  idCard: {
    width: 170,
    height: 110,
    backgroundColor: '#1E2C21',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(126,211,127,0.30)',
    padding: 12,
    zIndex: 2,
    elevation: 4,
  },
  idCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  idAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent },
  idLines: { flex: 1 },
  line: { height: 6, borderRadius: 3, backgroundColor: 'rgba(226,240,228,0.2)' },
  badgeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    marginTop: 18,
  },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 10, color: colors.onPrimary },
  avatarRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(126,211,127,0.08)',
    zIndex: 1,
  },
  mapCard: {
    width: 180,
    height: 120,
    backgroundColor: '#1E2C21',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(126,211,127,0.30)',
    position: 'relative',
    overflow: 'hidden',
  },
  routePath: {
    position: 'absolute',
    top: 40,
    left: 40,
    right: 40,
    bottom: 40,
    borderWidth: 2,
    borderColor: 'rgba(126,211,127,0.15)',
    borderStyle: 'dashed',
    borderRadius: radius.sm,
  },
  routeDot: { width: 8, height: 8, borderRadius: 4, position: 'absolute' },
  carMarker: { position: 'absolute', top: 32, right: 48 },
  shineCard: {
    width: 180,
    height: 120,
    backgroundColor: '#1E2C21',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(126,211,127,0.30)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  shineStars: { position: 'absolute', width: 54, height: 54 },
  shineCardText: { fontFamily: fonts.bold, fontSize: 11, color: colors.accent, marginTop: 12 },
  textWrap: { alignItems: 'center', width: '100%' },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, textAlign: 'center', marginBottom: 12 },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
});
```

- [ ] **Step 2: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: replace simple onboarding icons with premium abstract visual cards"`

---

### Task 3: Implement Setup Step Progress and Vehicle Type Selector

**Files:**
- Modify: [app/(setup)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28setup%29/index.tsx)

- [ ] **Step 1: Update app/(setup)/index.tsx to render visual progress bar and vehicle selector**
  Open [app/(setup)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28setup%29/index.tsx) and add a visual progress bar (filled to 50% or 100% depending on `step`) at the top, and add card-based Hatchback, Sedan, SUV selector icons mapped to the `type` state instead of the hardcoded placeholder.
  We will modify this in the next task together with the license plate input.

---

### Task 4: Implement Setup License-Plate-Styled Registration Input

**Files:**
- Modify: [app/(setup)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28setup%29/index.tsx)

- [ ] **Step 1: Replace inputs in app/(setup)/index.tsx with steps, progress, vehicle cards, and license plate box**
  Rewrite [app/(setup)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28setup%29/index.tsx) to implement Step 1 and Step 2 layouts with complete styles.
  Replace [app/(setup)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28setup%29/index.tsx) with:

```tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { vehicleService } from '@/services';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, radius } from '@/constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const VEHICLE_TYPES = [
  { id: 'hatchback' as const, label: 'Hatchback', icon: 'car-back' as const },
  { id: 'sedan' as const, label: 'Sedan', icon: 'car-sports' as const },
  { id: 'suv' as const, label: 'SUV', icon: 'car-suv' as const },
];

export default function SetupIndex() {
  const router = useRouter();
  const { user, completeOnboarding } = useAuth();
  
  const [step, setStep] = useState(1);

  // Step 1 Profile State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  // Step 2 Vehicle State
  const [regNumber, setRegNumber] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [type, setType] = useState<'hatchback' | 'sedan' | 'suv'>('sedan');
  const [society, setSociety] = useState('');
  const [slot, setSlot] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Societies for mock selection
  const [societies, setSocieties] = useState<string[]>([]);

  useEffect(() => {
    vehicleService.getSocieties().then((res) => {
      if (!res.error) setSocieties(res.data);
    });
  }, []);

  const handleNextStep = () => {
    if (!name.trim()) return setError('Please enter your name.');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email.');
    setError(null);
    setStep(2);
  };

  const handleFinish = async () => {
    if (regNumber.trim().length < 4) return setError('Invalid registration number.');
    if (!society) return setError('Please select a society.');
    if (!slot) return setError('Please enter a parking slot.');

    setSubmitting(true);
    setError(null);

    // 1. Add vehicle
    const vRes = await vehicleService.add({
      name: vehicleName || `${type.toUpperCase()} - ${regNumber.slice(-4)}`,
      registrationNumber: regNumber,
      type,
      societyName: society,
      parkingSlot: slot
    });

    if (vRes.error) {
      setSubmitting(false);
      return setError(vRes.error.message);
    }

    // 2. Complete onboarding profile update
    const err = await completeOnboarding({
      name,
      email,
      societyId: 'soc-new',
      societyName: society
    });

    setSubmitting(false);
    if (err) {
      setError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <Screen scroll={false} padded={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          
          {/* Visual Step Indicator Bar */}
          <View style={styles.stepIndicatorContainer}>
            <View style={styles.stepInfoRow}>
              <Text style={styles.stepInfoLabel}>Step {step} of 2</Text>
              <Text style={styles.stepInfoTitle}>
                {step === 1 ? 'Personal Profile' : 'Vehicle Details'}
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: step === 1 ? '50%' : '100%' }]} />
            </View>
          </View>

          <Text style={styles.headerTitle}>
            {step === 1 ? 'Tell us about yourself' : 'Add your first vehicle'}
          </Text>

          {step === 1 && (
            <View style={styles.formBlock}>
              <TextField 
                label="Full Name" 
                value={name} 
                onChangeText={setName} 
                placeholder="John Doe" 
                autoComplete="name"
              />
              <TextField 
                label="Email Address" 
                value={email} 
                onChangeText={setEmail} 
                placeholder="john@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          )}

          {step === 2 && (
            <View style={styles.formBlock}>
              {/* Registration License Plate Input Box */}
              <View style={styles.plateInputContainer}>
                <Text style={styles.inputLabel}>Registration Number</Text>
                <View style={styles.plateWrapper}>
                  <View style={styles.plateIndRegion}>
                    <Text style={styles.plateIndText}>IND</Text>
                    <View style={styles.plateCircle} />
                  </View>
                  <TextField 
                    value={regNumber} 
                    onChangeText={setRegNumber} 
                    placeholder="MH 01 AB 1234" 
                    autoCapitalize="characters"
                    style={styles.plateTextField}
                    inputStyle={styles.plateTextInput}
                  />
                </View>
              </View>

              {/* Vehicle Type Selector Cards */}
              <View style={styles.selectorSection}>
                <Text style={styles.inputLabel}>Vehicle Type</Text>
                <View style={styles.selectorGrid}>
                  {VEHICLE_TYPES.map((vt) => {
                    const active = type === vt.id;
                    return (
                      <TouchableOpacity
                        key={vt.id}
                        style={[styles.selectorCard, active && styles.selectorCardActive]}
                        onPress={() => setType(vt.id)}
                      >
                        <MaterialCommunityIcons 
                          name={vt.icon} 
                          size={28} 
                          color={active ? colors.primary : colors.textMuted} 
                        />
                        <Text style={[styles.selectorCardText, active && styles.selectorCardTextActive]}>
                          {vt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <TextField 
                label="Vehicle Nickname (Optional)" 
                value={vehicleName} 
                onChangeText={setVehicleName} 
                placeholder="My Car" 
              />
              
              <View style={styles.pickerRow}>
                <Text style={styles.inputLabel}>Society</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {societies.map(s => (
                    <Text 
                      key={s} 
                      style={[styles.chip, society === s && styles.chipActive]}
                      onPress={() => setSociety(s)}
                    >
                      {s}
                    </Text>
                  ))}
                </ScrollView>
              </View>

              <TextField 
                label="Parking Slot" 
                value={slot} 
                onChangeText={setSlot} 
                placeholder="A-102" 
                autoCapitalize="characters"
              />
            </View>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.footer}>
            {step === 1 ? (
              <PrimaryButton title="Next" onPress={handleNextStep} />
            ) : (
              <>
                <Text style={styles.backLink} onPress={() => setStep(1)}>Go Back</Text>
                <PrimaryButton title="Complete Setup" onPress={handleFinish} loading={submitting} />
              </>
            )}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 20, flexGrow: 1 },
  stepIndicatorContainer: { marginBottom: 28 },
  stepInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  stepInfoLabel: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accent },
  stepInfoTitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  progressBarBg: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, marginBottom: 24 },
  formBlock: { gap: 16 },
  inputLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 8 },
  plateInputContainer: { marginVertical: 4 },
  plateWrapper: { 
    flexDirection: 'row', 
    backgroundColor: '#FFFFFF', 
    borderRadius: radius.sm, 
    borderWidth: 2, 
    borderColor: '#D2DDD5',
    overflow: 'hidden',
    alignItems: 'center',
  },
  plateIndRegion: {
    width: 32,
    height: 52,
    backgroundColor: '#0F52BA',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 4,
    gap: 4,
  },
  plateIndText: { fontFamily: fonts.bold, fontSize: 9, color: '#FFFFFF' },
  plateCircle: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF', opacity: 0.8 },
  plateTextField: { flex: 1, borderWidth: 0, height: 52, backgroundColor: 'transparent', marginVertical: 0, paddingHorizontal: 12 },
  plateTextInput: { fontFamily: fonts.bold, fontSize: 18, color: '#111813', letterSpacing: 1.5, height: 52 },
  selectorSection: { marginVertical: 8 },
  selectorGrid: { flexDirection: 'row', gap: 10 },
  selectorCard: { 
    flex: 1, 
    height: 76,
    borderRadius: radius.md, 
    backgroundColor: colors.surface, 
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6
  },
  selectorCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(46,158,68,0.06)'
  },
  selectorCardText: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.textMuted },
  selectorCardTextActive: { color: colors.primary },
  pickerRow: { marginVertical: 8 },
  chip: { 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 16, 
    backgroundColor: colors.surface, 
    borderWidth: 1, 
    borderColor: colors.borderWarm, 
    marginRight: 8,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    color: colors.onPrimary,
    fontFamily: fonts.semiBold,
  },
  footer: { marginTop: 'auto', paddingTop: 32 },
  errorText: { fontFamily: fonts.regular, color: colors.danger, textAlign: 'center', marginTop: 16 },
  backLink: { fontFamily: fonts.semiBold, color: colors.primary, textAlign: 'center', marginBottom: 16, padding: 8 },
});
```

- [ ] **Step 2: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: implement step progress, vehicle type selector, and license plate input on setup screen"`
