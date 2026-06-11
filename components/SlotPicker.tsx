import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot } from '@/types/api';

const SLOTS: TimeSlot[] = ['6-8 AM', '8-10 AM', '4-6 PM'];

export function SlotPicker({ value, onChange }: { value: TimeSlot; onChange: (slot: TimeSlot) => void }) {
  return (
    <View style={styles.row}>
      {SLOTS.map((slot) => {
        const selected = slot === value;
        return (
          <Pressable
            key={slot}
            accessibilityRole="button"
            accessibilityLabel={`Time slot ${slot}`}
            accessibilityState={{ selected }}
            onPress={() => onChange(slot)}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{slot}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted },
  labelSelected: { color: colors.primary },
});
