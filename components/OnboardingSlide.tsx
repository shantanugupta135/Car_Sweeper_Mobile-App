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
              <MaterialCommunityIcons name="car-wash" size={54} color={colors.accent} />
              <View style={styles.shineStars}>
                <MaterialCommunityIcons name="star" size={14} color="#FFD700" style={{ position: 'absolute', top: -10, left: -10 }} />
                <MaterialCommunityIcons name="star" size={20} color="#FFD700" style={{ position: 'absolute', bottom: -12, right: -12 }} />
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
