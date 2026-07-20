import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { SlotPicker } from '@/components/SlotPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { scheduleService, subscriptionService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot } from '@/types/api';

const PAUSE_PRESETS = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAY_ABBRS: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Schedule() {
  const { t } = useTranslation();
  const schedule = useApi(() => scheduleService.get());
  const subscription = useApi(() => subscriptionService.getCurrent());
  const [pauseDays, setPauseDays] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const setSlot = async (slot: TimeSlot) => {
    setBusy(true);
    await scheduleService.setPreferredSlot(slot);
    await schedule.refetch();
    setBusy(false);
  };

  const selectDay = async (day: string) => {
    Alert.alert(
      t('schedule.confirmChangeTitle'),
      t('schedule.confirmChangeMsg', { day: t(`schedule.days.${day}`) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.done'),
          onPress: async () => {
            setBusy(true);
            const res = await scheduleService.updateInteriorDay(day);
            if (res.error) {
              Alert.alert('Error', res.error.message);
            } else {
              await schedule.refetch();
            }
            setBusy(false);
          },
        },
      ]
    );
  };

  const pause = () => {
    if (pauseDays === null) return;
    Alert.alert(t('schedule.confirmPauseTitle'), t('schedule.confirmPauseMsg', { date: isoInDays(pauseDays) }), [
      { text: t('common.cancel'), style: 'cancel' },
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
    Alert.alert(t('schedule.confirmResumeTitle'), t('schedule.confirmResumeMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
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

  const loading = schedule.loading || subscription.loading;
  const error = schedule.error || subscription.error;
  const scheduleData = schedule.data;

  if (loading) {
    return (
      <Screen>
        <AppHeader title={t('schedule.title')} subtitle={t('schedule.subtitle')} />
        <Skeleton height={120} />
        <Skeleton height={160} />
        <Skeleton height={140} />
      </Screen>
    );
  }

  if (error || !scheduleData) {
    return (
      <Screen>
        <AppHeader title={t('schedule.title')} subtitle={t('schedule.subtitle')} />
        <EmptyState
          icon="wifi-off"
          title={t('liveStatus.errLoadStatus')}
          message={error || 'No schedule data'}
          actionLabel={t('common.retry')}
          onAction={() => {
            schedule.refetch();
            subscription.refetch();
          }}
        />
      </Screen>
    );
  }

  // Determine if active subscription supports interior wash (Premium or Elite)
  const supportsInterior =
    subscription.data?.active &&
    (subscription.data?.planId === 'premium' || subscription.data?.planId === 'elite');

  return (
    <Screen>
      <AppHeader title={t('schedule.title')} subtitle={t('schedule.subtitle')} />

      <Text style={styles.sectionTitle}>{t('schedule.preferredSlot')}</Text>
      <SlotPicker value={scheduleData.preferredSlot} onChange={setSlot} />

      {supportsInterior && (
        <>
          <Text style={[styles.sectionTitle, styles.sectionGap]}>{t('schedule.interiorCleanDay')}</Text>
          <Card>
            <Text style={styles.cardSubtitle}>{t('schedule.interiorCleanDaySubtitle')}</Text>
            <View style={styles.daysRow}>
              {WEEKDAYS.map((day) => {
                const isActive = scheduleData.interiorCleanDay === day;
                const isPending = scheduleData.pendingInteriorCleanDay === day;
                const isSelected = isActive || isPending;
                const abbr = WEEKDAY_ABBRS[day];

                return (
                  <Pressable
                    key={day}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${day}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => selectDay(day)}
                    disabled={busy}
                    style={[
                      styles.dayButton,
                      isActive && styles.dayButtonActive,
                      isPending && styles.dayButtonPending,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isActive && styles.dayTextActive,
                        isPending && styles.dayTextPending,
                      ]}
                    >
                      {abbr}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {scheduleData.pendingInteriorCleanDay && (
              <View style={styles.noticeContainer}>
                <MaterialCommunityIcons name="information" size={18} color={colors.warning} />
                <Text style={styles.noticeText}>
                  {t('schedule.pendingNotice', { day: t(`schedule.days.${scheduleData.pendingInteriorCleanDay}`) })}
                </Text>
              </View>
            )}
          </Card>
        </>
      )}

      <Text style={[styles.sectionTitle, styles.sectionGap]}>{t('schedule.vacationMode')}</Text>
      {scheduleData.isPaused ? (
        <Card style={styles.pausedCard}>
          <MaterialCommunityIcons name="pause-circle" size={28} color={colors.warning} />
          <View style={styles.pausedBody}>
            <Text style={styles.pausedTitle}>{t('schedule.servicePaused')}</Text>
            <Text style={styles.pausedSub}>
              {scheduleData.pausedFromIso} → {scheduleData.pausedUntilIso}
            </Text>
          </View>
          <SecondaryButton title={t('schedule.resumeBtn')} onPress={resume} disabled={busy} icon="play" />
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
          <PrimaryButton title={t('schedule.pauseBtn')} onPress={pause} disabled={pauseDays === null || busy} icon="pause" />
        </Card>
      )}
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
  cardSubtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginBottom: 12 },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dayButtonPending: { borderColor: colors.warning, backgroundColor: colors.warningSoft },
  dayText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  dayTextActive: { color: colors.primary },
  dayTextPending: { color: colors.warning },
  noticeContainer: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningSoft,
    borderWidth: 1,
    padding: 10,
    borderRadius: radius.md,
    marginTop: 8,
  },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.warning, lineHeight: 16 },
});
