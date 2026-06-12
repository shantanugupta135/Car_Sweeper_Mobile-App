import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { PhotoComparePair } from '@/components/PhotoComparePair';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { historyService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function Photos() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();

  const photos = useApi(
    () => (serviceId ? historyService.getPhotos(serviceId) : Promise.resolve({ data: null })),
    [serviceId]
  );
  const records = useApi(() => historyService.list());
  const record = records.data?.find((r) => r.id === serviceId) ?? null;

  return (
    <Screen>
      <AppHeader title="Wash Photos" subtitle={record ? `${record.type} · ${record.dateIso}` : undefined} />

      {photos.loading ? (
        <Skeleton height={160} />
      ) : photos.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load photos" message={photos.error} actionLabel="Retry" onAction={photos.refetch} />
      ) : !photos.data ? (
        <EmptyState
          icon="image-off-outline"
          title="No photos for this service"
          message="Photos are captured for completed washes. They'll appear here right after your next clean."
        />
      ) : (
        <Card>
          <Text style={styles.caption}>Proof of shine — captured by your cleaner</Text>
          <PhotoComparePair photoSet={photos.data} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  caption: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, marginBottom: 12 },
});
