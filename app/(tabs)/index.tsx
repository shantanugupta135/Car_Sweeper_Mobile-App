import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { GradientCard } from '@/components/GradientCard';
import { Badge } from '@/components/Badge';
import { ProgressRing } from '@/components/ProgressRing';
import { StatTile } from '@/components/StatTile';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { VehicleSwitcher } from '@/components/VehicleSwitcher';
import { NotificationBell } from '@/components/NotificationBell';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import {
  cleaningService,
  historyService,
  notificationService,
  scheduleService,
  statsService,
  vehicleService,
} from '@/services';
import { colors, fonts, radius, statusMeta } from '@/constants/theme';

export default function Home() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const vehicles = useApi(() => vehicleService.list());
  const stats = useApi(() => statsService.getMonthlyStats());
  const schedule = useApi(() => scheduleService.get());
  const unread = useApi(() => notificationService.unreadCount());
  const job = useApi(
    () => (selectedId ? cleaningService.getActiveJob(selectedId) : Promise.resolve({ data: null })),
    [selectedId]
  );
  const recent = useApi(
    () => (selectedId ? historyService.list(selectedId) : Promise.resolve({ data: [] })),
    [selectedId]
  );

  useEffect(() => {
    const list = vehicles.data;
    if (list && list.length > 0 && (!selectedId || !list.some((v) => v.id === selectedId))) {
      setSelectedId(list[0].id);
    }
  }, [vehicles.data, selectedId]);

  useFocusEffect(
    useCallback(() => {
      unread.refetch();
      vehicles.refetch();
      schedule.refetch();
      recent.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const selected = vehicles.data?.find((v) => v.id === selectedId) ?? null;

  if (vehicles.loading) {
    return (
      <Screen tabBarClearance>
        <Skeleton height={44} style={{ marginTop: 24 }} />
        <Skeleton height={180} />
        <Skeleton height={100} />
        <Skeleton height={100} />
      </Screen>
    );
  }

  if (vehicles.error) {
    return (
      <Screen tabBarClearance>
        <EmptyState
          icon="wifi-off"
          title={t('ownerHome.errGarageTitle')}
          message={vehicles.error}
          actionLabel={t('common.retry')}
          onAction={vehicles.refetch}
        />
      </Screen>
    );
  }

  if (!vehicles.data || vehicles.data.length === 0) {
    return (
      <Screen tabBarClearance>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greetLabel}>{t('ownerHome.greet')}</Text>
            <Text style={styles.greeting}>{t('ownerHome.greeting', { name: user?.name.split(' ')[0] ?? t('ownerHome.greetingDefault') })}</Text>
          </View>
          <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
        </View>
        <EmptyState
          icon="car-outline"
          title={t('ownerHome.addFirstCarTitle')}
          message={t('ownerHome.errGarageMsg')}
          actionLabel={t('ownerHome.addCarBtn')}
          onAction={() => router.push('/(tabs)/add-car')}
        />
      </Screen>
    );
  }

  const meta = job.data ? statusMeta[job.data.status] : null;

  return (
    <Screen tabBarClearance>
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(300)} style={styles.headerRow}>
        <View>
          <Text style={styles.greetLabel}>{t('ownerHome.greet')}</Text>
          <Text style={styles.greeting}>{t('ownerHome.greeting', { name: user?.name.split(' ')[0] ?? t('ownerHome.greetingDefault') })}</Text>
        </View>
        <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
      </Animated.View>

      {/* Paused banner */}
      {schedule.data?.isPaused && (
        <Card style={styles.pausedCard} onPress={() => router.push('/schedule')} accessibilityLabel="Service paused, manage schedule">
          <MaterialCommunityIcons name="pause-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.pausedText}>{t('ownerHome.pausedBanner')}</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.warning} />
        </Card>
      )}

      {/* Vehicle switcher */}
      <VehicleSwitcher vehicles={vehicles.data} selectedId={selectedId ?? ''} onSelect={setSelectedId} />

      {/* CRED-style status statement */}
      {selected && (
        <Animated.Text entering={FadeInDown.delay(80).duration(300)} style={styles.statement}>
          {job.data ? (
            <>
              {t('ownerHome.statusCleaning', { name: selected.name })}
            </>
          ) : (
            <>
              {t('ownerHome.statusReady', { name: selected.name })}
            </>
          )}
        </Animated.Text>
      )}

      {/* Hero card */}
      {selected && (
        <Animated.View entering={FadeInDown.delay(160).duration(300)}>
          <GradientCard
            onPress={() =>
              router.push({ pathname: '/cleaning-status', params: { vehicleId: selected.id } })
            }
            accessibilityLabel={`${selected.name} cleaning status`}
            style={styles.hero}
          >
            <View style={styles.heroRow}>
              <View style={styles.heroLeft}>
                {meta ? (
                  <Badge
                    label={meta.label}
                    tone={meta.tone}
                    icon={meta.icon}
                    pulse={job.data?.status === 'cleaning' || job.data?.status === 'waiting'}
                  />
                ) : (
                  <Badge label={t('ownerHome.noWashToday')} tone="neutral" icon="weather-night" />
                )}
                <Text style={styles.heroName}>{selected.name}</Text>
                <Text style={styles.heroPlate}>{selected.registrationNumber}</Text>
              </View>
              {job.data ? (
                <ProgressRing
                  progress={job.data.progress}
                  size={96}
                  onCard
                  sublabel={t('ownerHome.progressDone')}
                  pulsing={job.data.status === 'cleaning'}
                />
              ) : (
                <ProgressRing
                  progress={selected.healthScore}
                  size={96}
                  onCard
                  label={`${selected.healthScore}`}
                  sublabel={t('ownerHome.progressHealth')}
                />
              )}
            </View>
            <View style={styles.heroFooter}>
              <Text style={styles.heroFooterText}>
                {job.data ? t('ownerHome.cleanerLabel', { name: job.data.cleaner.name }) : t('ownerHome.nextCleanTime', { day: stats.data?.nextCleanDay ?? '', time: stats.data?.nextCleanTime ?? '' })}
              </Text>
              <Text style={styles.heroFooterText}>
                {job.data ? t('ownerHome.etaLabel', { time: job.data.estimatedEnd }) : t('ownerHome.viewDetails')}
              </Text>
            </View>
          </GradientCard>
        </Animated.View>
      )}

      {/* Stats grid */}
      <View style={styles.grid}>
        <StatTile entering={FadeInDown.delay(240).duration(300)} icon="clock-outline" label="Next Clean" value={stats.data?.nextCleanTime ?? '—'} sublabel={stats.data?.nextCleanDay ?? ''} tone="accent" />
        <StatTile
          entering={FadeInDown.delay(300).duration(300)}
          icon="star"
          label="Rating"
          value={`${stats.data?.avgRating ?? '—'}/5`}
          sublabel="Avg. this month"
          tone="warning"
          onPress={() => router.push('/(tabs)/history')}
        />
        <StatTile entering={FadeInDown.delay(360).duration(300)} icon="water" label="This Month" value={`${stats.data?.washesThisMonth ?? '—'}`} sublabel={`${stats.data?.missedThisMonth ?? 0} missed`} tone="primary" />
        <StatTile entering={FadeInDown.delay(420).duration(300)} icon="trending-up" label="Streak" value={`${stats.data?.streakDays ?? '—'} days`} sublabel="Keep it going!" tone="success" />
      </View>

      {/* Recent activity */}
      <Animated.View entering={FadeInDown.delay(480).duration(300)} style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>{t('ownerHome.recentActivity')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View all history" onPress={() => router.push('/(tabs)/history')} hitSlop={8}>
          <Text style={styles.sectionLink}>{t('ownerHome.viewAll')}</Text>
        </Pressable>
      </Animated.View>
      {(recent.data ?? []).length === 0 ? (
        <Text style={styles.noActivityText}>{t('ownerHome.noRecentCleans')}</Text>
      ) : (
        (recent.data ?? []).slice(0, 5).map((r, i) => (
          <Card
            key={r.id}
            entering={FadeInDown.delay(540 + i * 50).duration(300)}
            style={styles.activityRow}
            onPress={() => router.push('/(tabs)/history')}
            accessibilityLabel={`${r.type} on ${r.dateIso}`}
          >
            <View style={[styles.activityIcon, r.status === 'completed' ? styles.activityDone : styles.activityMissed]}>
              <MaterialCommunityIcons
                name={r.status === 'completed' ? 'car-wash' : 'close-circle-outline'}
                size={18}
                color={r.status === 'completed' ? colors.success : colors.danger}
              />
            </View>
            <View style={styles.activityBody}>
              <Text style={styles.activityTitle}>{r.type}</Text>
              <Text style={styles.activitySub}>
                {r.dateIso} at {r.time}
              </Text>
            </View>
            <Badge label={r.status === 'completed' ? t('common.completed') : t('common.missed')} tone={r.status === 'completed' ? 'success' : 'danger'} />
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  greetLabel: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.primary, letterSpacing: 2 },
  greeting: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.text },
  pausedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningSoft,
    marginBottom: 12,
  },
  pausedText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.warning },
  statement: {
    fontFamily: fonts.headingBold,
    fontSize: 24,
    color: colors.text,
    lineHeight: 31,
    marginTop: 18,
    letterSpacing: -0.4,
  },
  statementHi: { color: colors.primary },
  hero: { marginTop: 14 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLeft: { gap: 8, flex: 1, paddingRight: 12 },
  heroName: { fontFamily: fonts.extraBold, fontSize: 22, color: colors.text, letterSpacing: -0.3 },
  heroPlate: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'], letterSpacing: 0.5 },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  heroFooterText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  sectionLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  activityIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityDone: { backgroundColor: colors.successSoft },
  activityMissed: { backgroundColor: colors.dangerSoft },
  activityBody: { flex: 1 },
  activityTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  activitySub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  noActivityText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
