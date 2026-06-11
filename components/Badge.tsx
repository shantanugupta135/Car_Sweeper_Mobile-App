import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fonts, radius, toneColors, type Tone } from '@/constants/theme';

interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const { fg, bg } = toneColors[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon ? <MaterialCommunityIcons name={icon} size={12} color={fg} /> : null}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
});
