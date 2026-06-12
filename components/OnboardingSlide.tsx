import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface OnboardingSlideProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
}

export function OnboardingSlide({ icon, title, body }: OnboardingSlideProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.slide, { width }]}>
      <View style={styles.iconWrap}>
        <MaterialCommunityIcons name={icon} size={64} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  iconWrap: {
    width: 140,
    height: 140,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.text, textAlign: 'center', marginBottom: 12 },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 23 },
});
