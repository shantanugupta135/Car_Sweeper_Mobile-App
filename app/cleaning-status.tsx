import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { FadeInDown } from 'react-native-reanimated';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { ProgressRing } from '@/components/ProgressRing';
import { TimelineStep } from '@/components/TimelineStep';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { StarRating } from '@/components/StarRating';
import { useApi } from '@/hooks/useApi';
import { cleaningService, vehicleService } from '@/services';
import { colors, fonts, radius, statusMeta } from '@/constants/theme';

export default function CleaningStatus() {
  const { t } = useTranslation();
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();

  const vehicles = useApi(() => vehicleService.list());
  const job = useApi(
    () => (vehicleId ? cleaningService.getActiveJob(vehicleId) : Promise.resolve({ data: null })),
    [vehicleId]
  );

  const vehicle = vehicles.data?.find((v) => v.id === vehicleId) ?? null;

  const steps = job.data?.steps ?? [];
  const isJobActive = job.data?.status !== 'completed';
  const activeIndex = isJobActive ? steps.findIndex((s) => !s.done) : -1;

  return (
    <Screen>
      <AppHeader title={t('liveStatus.title')} subtitle={vehicle ? `${vehicle.name} · ${vehicle.registrationNumber}` : undefined} />

      {job.loading ? (
        <>
          <Skeleton height={200} round={100} style={{ alignSelf: 'center', width: 200 }} />
          <Skeleton height={80} />
          <Skeleton height={200} />
        </>
      ) : job.error ? (
        <EmptyState icon="wifi-off" title={t('liveStatus.errLoadStatus')} message={job.error} actionLabel={t('common.retry')} onAction={job.refetch} />
      ) : !job.data ? (
        <EmptyState
          icon="weather-night"
          title={t('liveStatus.noWashTitle')}
          message={t('liveStatus.noWashMsg')}
        />
      ) : (
        <>
          {/* Ring */}
          <View style={styles.ringWrap}>
            <ProgressRing
              progress={job.data.progress}
              size={180}
              strokeWidth={10}
              sublabel={statusMeta[job.data.status].label}
              pulsing={job.data.status === 'cleaning'}
            />
            <Text style={styles.eta}>
              {t('liveStatus.estCompletion', { time: '' })} <Text style={styles.etaStrong}>{job.data.estimatedEnd}</Text>
            </Text>
          </View>

          {/* Services chips */}
          <View style={styles.chips}>
            {job.data.services.map((s) => (
              <Badge key={s} label={s} tone="accent" icon="check" />
            ))}
          </View>

          {/* Cleaner card */}
          <Card style={styles.cleanerCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {job.data.cleaner.name.split(' ').map((n) => n[0]).join('')}
              </Text>
            </View>
            <View style={styles.cleanerBody}>
              <Text style={styles.cleanerName}>{job.data.cleaner.name}</Text>
              <View style={styles.cleanerRating}>
                <StarRating value={Math.round(job.data.cleaner.rating)} size={14} />
                <Text style={styles.cleanerRatingText}>{job.data.cleaner.rating}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Call ${job.data.cleaner.name}`}
              onPress={() => Linking.openURL(`tel:${job.data?.cleaner.phone ?? ''}`)}
              style={({ pressed }) => [styles.contactBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="phone" size={18} color={colors.accent} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${job.data.cleaner.name}`}
              onPress={() => Linking.openURL(`sms:${job.data?.cleaner.phone ?? ''}`)}
              style={({ pressed }) => [styles.contactBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="message-outline" size={18} color={colors.accent} />
            </Pressable>
          </Card>

          {/* Timeline */}
          <Text style={styles.sectionTitle}>Progress Timeline</Text>
          <Card>
            {steps.map((step, i) => (
              <TimelineStep
                key={step.label}
                label={step.label}
                time={step.time}
                done={step.done}
                active={i === activeIndex}
                last={i === steps.length - 1}
                entering={FadeInDown.delay(100 + i * 80).springify().damping(15)}
              />
            ))}
          </Card>

          {/* Photos teaser */}
          <Card style={styles.photosCard} accessibilityLabel="Before and after photos">
            <MaterialCommunityIcons name="image-multiple-outline" size={22} color={colors.primary} />
            <View style={styles.photosBody}>
              <Text style={styles.photosTitle}>Before & after photos</Text>
              <Text style={styles.photosSub}>Available here once the wash is completed</Text>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: 'center', gap: 12, marginVertical: 16 },
  eta: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  etaStrong: { fontFamily: fonts.bold, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 16 },
  cleanerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  cleanerBody: { flex: 1 },
  cleanerName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  cleanerRating: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  cleanerRatingText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  contactBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.85 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginBottom: 12 },
  photosCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  photosBody: { flex: 1 },
  photosTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  photosSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
});
