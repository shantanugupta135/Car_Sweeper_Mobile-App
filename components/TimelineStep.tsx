import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface TimelineStepProps {
  label: string;
  time: string;
  done: boolean;
  last?: boolean;
}

export function TimelineStep({ label, time, done, last }: TimelineStepProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.dot, done && styles.dotDone]}>
          {done ? (
            <MaterialCommunityIcons name="check" size={12} color={colors.onPrimary} />
          ) : (
            <View style={styles.dotInner} />
          )}
        </View>
        {!last && <View style={[styles.line, done && styles.lineDone]} />}
      </View>
      <View style={styles.body}>
        <Text style={[styles.label, done && styles.labelDone]}>{label}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
    </View>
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
  },
  dotDone: { backgroundColor: colors.primary },
  dotInner: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.textMuted },
  line: { width: 2, flex: 1, minHeight: 28, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.primary },
  body: { marginLeft: 12, paddingBottom: 24 },
  label: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted },
  labelDone: { color: colors.text },
  time: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
