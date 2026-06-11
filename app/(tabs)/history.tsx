import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { StarRating } from '@/components/StarRating';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { VehicleSwitcher } from '@/components/VehicleSwitcher';
import { useApi } from '@/hooks/useApi';
import { historyService, vehicleService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function History() {
  const router = useRouter();
  const [vehicleFilter, setVehicleFilter] = useState<string | null>(null);

  const vehicles = useApi(() => vehicleService.list());
  const records = useApi(() => historyService.list(vehicleFilter ?? undefined), [vehicleFilter]);

  useFocusEffect(
    useCallback(() => {
      records.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const allVehicles = vehicles.data ?? [];
  // Prepend a pseudo "All" chip by using VehicleSwitcher only for actual vehicles
  // and a separate All pill when 2+ vehicles exist.

  return (
    <Screen tabBarClearance>
      <AppHeader title="Service History" backable={false} />

      {allVehicles.length >= 2 && (
        <View style={styles.filterRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show all vehicles"
            accessibilityState={{ selected: vehicleFilter === null }}
            onPress={() => setVehicleFilter(null)}
            style={[styles.allChip, vehicleFilter === null && styles.allChipSelected]}
          >
            <Text style={[styles.allChipText, vehicleFilter === null && styles.allChipTextSelected]}>All</Text>
          </Pressable>
          <View style={styles.switcherWrap}>
            <VehicleSwitcher vehicles={allVehicles} selectedId={vehicleFilter ?? ''} onSelect={setVehicleFilter} />
          </View>
        </View>
      )}

      {records.loading ? (
        <>
          <Skeleton height={84} />
          <Skeleton height={84} />
          <Skeleton height={84} />
        </>
      ) : records.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load history" message={records.error} actionLabel="Retry" onAction={records.refetch} />
      ) : (records.data ?? []).length === 0 ? (
        <EmptyState
          icon="history"
          title="No services yet"
          message="Once your daily cleans start, every wash shows up here with photos and ratings."
        />
      ) : (
        (records.data ?? []).map((r) => {
          const vehicle = allVehicles.find((v) => v.id === r.vehicleId);
          const completed = r.status === 'completed';
          return (
            <Card key={r.id} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.rowBody}>
                  <Text style={styles.type}>{r.type}</Text>
                  <Text style={styles.meta}>
                    {r.dateIso} · {r.time} · {r.cleanerName}
                  </Text>
                  {vehicle ? <Text style={styles.vehicle}>{vehicle.name}</Text> : null}
                </View>
                <Badge label={completed ? 'Completed' : 'Missed'} tone={completed ? 'success' : 'danger'} icon={completed ? 'check' : 'close'} />
              </View>
              <View style={styles.rowBottom}>
                {completed && r.rating > 0 ? (
                  <StarRating value={r.rating} size={16} />
                ) : completed ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Rate this service"
                    onPress={() => router.push({ pathname: '/rating', params: { serviceId: r.id } })}
                    style={styles.actionLink}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="star-outline" size={16} color={colors.primary} />
                    <Text style={styles.actionText}>Rate</Text>
                  </Pressable>
                ) : (
                  <View />
                )}
                {completed && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View before and after photos"
                    onPress={() => router.push({ pathname: '/photos', params: { serviceId: r.id } })}
                    style={styles.actionLink}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="image-multiple-outline" size={16} color={colors.accent} />
                    <Text style={[styles.actionText, { color: colors.accent }]}>Photos</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  allChip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  allChipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  allChipTextSelected: { color: colors.onPrimary },
  switcherWrap: { flex: 1 },
  row: { marginBottom: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rowBody: { flex: 1, paddingRight: 8 },
  type: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  vehicle: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accent, marginTop: 2 },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
  actionText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
});
