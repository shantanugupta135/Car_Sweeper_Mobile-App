import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { SlotPicker } from '@/components/SlotPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { scheduleService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot } from '@/types/api';

const PAUSE_PRESETS = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Schedule() {
  const schedule = useApi(() => scheduleService.get());
  const [pauseDays, setPauseDays] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const setSlot = async (slot: TimeSlot) => {
    setBusy(true);
    await scheduleService.setPreferredSlot(slot);
    await schedule.refetch();
    setBusy(false);
  };

  const pause = () => {
    if (pauseDays === null) return;
    Alert.alert('Pause service?', `Cleaning will be paused until ${isoInDays(pauseDays)}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pause',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          await scheduleService.pause(isoInDays(0), isoInDays(pauseDays));
          await schedule.refetch();
          setPauseDays(null);
          setBusy(false);
        },
      },
    ]);
  };

  const resume = () => {
    Alert.alert('Resume service?', 'Daily cleaning will restart from tomorrow morning.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resume',
        onPress: async () => {
          setBusy(true);
          await scheduleService.resume();
          await schedule.refetch();
          setBusy(false);
        },
      },
    ]);
  };

  return (
    <Screen>
      <AppHeader title="Schedule & Pause" subtitle="Control when we clean" />

      {schedule.loading ? (
        <>
          <Skeleton height={120} />
          <Skeleton height={160} />
        </>
      ) : schedule.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={schedule.error} actionLabel="Retry" onAction={schedule.refetch} />
      ) : schedule.data ? (
        <>
          <Text style={styles.sectionTitle}>Preferred time slot</Text>
          <SlotPicker value={schedule.data.preferredSlot} onChange={setSlot} />

          <Text style={[styles.sectionTitle, styles.sectionGap]}>Vacation mode</Text>
          {schedule.data.isPaused ? (
            <Card style={styles.pausedCard}>
              <MaterialCommunityIcons name="pause-circle" size={28} color={colors.warning} />
              <View style={styles.pausedBody}>
                <Text style={styles.pausedTitle}>Service paused</Text>
                <Text style={styles.pausedSub}>
                  {schedule.data.pausedFromIso} → {schedule.data.pausedUntilIso}
                </Text>
              </View>
              <SecondaryButton title="Resume" onPress={resume} disabled={busy} icon="play" />
            </Card>
          ) : (
            <Card>
              <Text style={styles.pauseHint}>
                Going out of town? Pause daily cleaning and resume any time. Unused days are not billed.
              </Text>
              <View style={styles.presetRow}>
                {PAUSE_PRESETS.map((p) => {
                  const selected = pauseDays === p.days;
                  return (
                    <Pressable
                      key={p.days}
                      accessibilityRole="button"
                      accessibilityLabel={`Pause for ${p.label}`}
                      accessibilityState={{ selected }}
                      onPress={() => setPauseDays(p.days)}
                      style={[styles.preset, selected && styles.presetSelected]}
                    >
                      <Text style={[styles.presetText, selected && styles.presetTextSelected]}>{p.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <PrimaryButton title="Pause Cleaning" onPress={pause} disabled={pauseDays === null || busy} icon="pause" />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  sectionGap: { marginTop: 28 },
  pausedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warningSoft, borderColor: colors.warningSoft },
  pausedBody: { flex: 1 },
  pausedTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  pausedSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2, fontVariant: ['tabular-nums'] },
  pauseHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: 14 },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  preset: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  presetText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  presetTextSelected: { color: colors.primary },
});
