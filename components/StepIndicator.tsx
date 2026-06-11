import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface StepIndicatorProps {
  steps: string[];
  current: number; // index of active step
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <View style={styles.row}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            {i > 0 && <View style={[styles.line, done || active ? styles.lineDone : null]} />}
            <View style={styles.step}>
              <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
                {done ? (
                  <MaterialCommunityIcons name="check" size={14} color={colors.onPrimary} />
                ) : (
                  <Text style={[styles.dotNum, active && styles.dotNumActive]}>{i + 1}</Text>
                )}
              </View>
              <Text style={[styles.label, (done || active) && styles.labelActive]}>{label}</Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  step: { alignItems: 'center', width: 64 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  dotActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dotNum: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  dotNumActive: { color: colors.primary },
  label: { fontFamily: fonts.regular, fontSize: 10, color: colors.textMuted, marginTop: 4 },
  labelActive: { fontFamily: fonts.semiBold, color: colors.text },
  line: { flex: 1, height: 2, backgroundColor: colors.border, marginTop: 13, marginHorizontal: -18 },
  lineDone: { backgroundColor: colors.primary },
});
