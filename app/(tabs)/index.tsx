import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
import { CarHero } from '@/components/CarHero';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { useReveal } from '@/hooks/useReveal';
import {
  cleaningService,
  historyService,
  notificationService,
  scheduleService,
  statsService,
  vehicleService,
} from '@/services';
import { colors, fonts, statusMeta } from '@/constants/theme';

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const heroReveal = useReveal(0);
  const statsReveal = useReveal(80);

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
          title="Couldn't load your garage"
          message={vehicles.error}
          actionLabel="Retry"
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
            <Text style={styles.greetLabel}>CARSGLOW</Text>
            <Text style={styles.greeting}>Hi {user?.name.split(' ')[0] ?? 'there'}</Text>
          </View>
          <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
        </View>
        <EmptyState
          icon="car-outline"
          title="Add your first car"
          message="Tell us about your vehicle and we'll have it shining every morning."
          actionLabel="Add Your Car"
          onAction={() => router.push('/(tabs)/add-car')}
        />
      </Screen>
    );
  }

  const meta = job.data ? statusMeta[job.data.status] : null;

  return (
    <Screen tabBarClearance>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greetLabel}>CARSGLOW</Text>
          <Text style={styles.greeting}>Hi {user?.name.split(' ')[0] ?? 'there'}</Text>
        </View>
        <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
      </View>

      {/* Paused banner */}
      {schedule.data?.isPaused && (
        <Card style={styles.pausedCard} onPress={() => router.push('/schedule')} accessibilityLabel="Service paused, manage schedule">
          <MaterialCommunityIcons name="pause-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.pausedText}>Service paused — tap to manage</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.warning} />
        </Card>
      )}

      {/* Vehicle switcher */}
      <VehicleSwitcher vehicles={vehicles.data} selectedId={selectedId ?? ''} onSelect={setSelectedId} />

      {/* CRED-style status statement */}
      {selected && (
        <Text style={styles.statement}>
          {job.data ? (
            <>
              Your <Text style={styles.statementHi}>{selected.name}</Text> is being cleaned right now.
            </>
          ) : (
            <>
              Your <Text style={styles.statementHi}>{selected.name}</Text> is ready for the day.
            </>
          )}
        </Text>
      )}

      {/* Hero card */}
      {selected && (
        <Animated.View style={heroReveal}>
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
                <Badge label={meta.label} tone="neutral" icon={meta.icon} />
              ) : (
                <Badge label="No wash today" tone="neutral" icon="weather-night" />
              )}
              <Text style={styles.heroName}>{selected.name}</Text>
              <Text style={styles.heroPlate}>{selected.registrationNumber}</Text>
              <View style={styles.heroHealthRow}>
                <MaterialCommunityIcons name="star-four-points" size={14} color={colors.primary} />
                <Text style={styles.heroHealth}>Health {selected.healthScore}%</Text>
              </View>
            </View>
            {job.data ? (
              <ProgressRing progress={job.data.progress} size={96} onCard />
            ) : (
              <View style={styles.heroCar}>
                <CarHero size={104} tint={colors.primary} />
              </View>
            )}
          </View>
          <View style={styles.heroFooter}>
            <Text style={styles.heroFooterText}>
              {job.data ? `Cleaner: ${job.data.cleaner.name}` : `Next clean ${stats.data?.nextCleanDay ?? ''} ${stats.data?.nextCleanTime ?? ''}`}
            </Text>
            <Text style={styles.heroFooterText}>
              {job.data ? `ETA ${job.data.estimatedEnd} ›` : 'View details ›'}
            </Text>
          </View>
        </GradientCard>
        </Animated.View>
      )}

      {/* Stats grid */}
      <Animated.View style={[styles.grid, statsReveal]}>
        <StatTile icon="clock-outline" label="Next Clean" value={stats.data?.nextCleanTime ?? '—'} sublabel={stats.data?.nextCleanDay ?? ''} tone="accent" />
        <StatTile
          icon="star"
          label="Rating"
          value={`${stats.data?.avgRating ?? '—'}/5`}
          sublabel="Avg. this month"
          tone="warning"
          onPress={() => router.push('/(tabs)/history')}
        />
        <StatTile icon="water" label="This Month" value={`${stats.data?.washesThisMonth ?? '—'}`} sublabel={`${stats.data?.missedThisMonth ?? 0} missed`} tone="primary" />
        <StatTile icon="trending-up" label="Streak" value={`${stats.data?.streakDays ?? '—'} days`} sublabel="Keep it going!" tone="success" />
      </Animated.View>

      {/* Recent activity */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View all history" onPress={() => router.push('/(tabs)/history')} hitSlop={8}>
          <Text style={styles.sectionLink}>View All ›</Text>
        </Pressable>
      </View>
      {(recent.data ?? []).slice(0, 3).map((r) => (
        <Card key={r.id} style={styles.activityRow} onPress={() => router.push('/(tabs)/history')} accessibilityLabel={`${r.type} on ${r.dateIso}`}>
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
          <Badge label={r.status === 'completed' ? 'Done' : 'Missed'} tone={r.status === 'completed' ? 'success' : 'danger'} />
        </Card>
      ))}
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
  heroLeft: { gap: 6, flex: 1, paddingRight: 12 },
  heroCar: { width: 120 },
  heroName: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.text },
  heroPlate: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  heroHealthRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroHealth: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.primary },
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
});
