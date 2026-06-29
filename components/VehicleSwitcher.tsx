import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '@/constants/theme';
import type { Vehicle, VehicleType } from '@/types/api';

const typeIcons: Record<VehicleType, keyof typeof MaterialCommunityIcons.glyphMap> = {
  sedan: 'car-side',
  suv: 'car-estate',
  hatchback: 'car-hatchback',
  bike: 'motorbike',
};

interface VehicleSwitcherProps {
  vehicles: Vehicle[];
  selectedId: string;
  onSelect: (vehicleId: string) => void;
}

export function VehicleSwitcher({ vehicles, selectedId, onSelect }: VehicleSwitcherProps) {
  if (vehicles.length < 2) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {vehicles.map((v) => {
        const selected = v.id === selectedId;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${v.name}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(v.id)}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name={typeIcons[v.type]}
              size={16}
              color={selected ? colors.onPrimary : colors.text}
            />
            <Text style={[styles.label, selected && styles.labelSelected]}>{v.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -20 },
  row: { gap: 8, paddingHorizontal: 20, paddingVertical: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.glass,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 40,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary, ...shadow.glow },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  labelSelected: { color: colors.onPrimary },
});

export { typeIcons };
