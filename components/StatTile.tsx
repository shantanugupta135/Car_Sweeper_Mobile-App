import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, toneColors, type Tone } from '@/constants/theme';
import { Card } from '@/components/Card';

interface StatTileProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  sublabel: string;
  tone?: Tone;
  onPress?: () => void;
}

export function StatTile({ icon, label, value, sublabel, tone = 'primary', onPress }: StatTileProps) {
  const { fg, bg } = toneColors[tone];
  return (
    <Card onPress={onPress} style={styles.tile} accessibilityLabel={`${label}: ${value}, ${sublabel}`}>
      <View style={[styles.iconWrap, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={icon} size={20} color={fg} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.sublabel}>{sublabel}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: '45%' },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  value: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.text, marginTop: 2 },
  sublabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 1 },
});
