import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { NotificationRow } from '@/components/NotificationRow';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services';
import { colors, fonts } from '@/constants/theme';
import type { AppNotification } from '@/types/api';

export default function Notifications() {
  const router = useRouter();
  const { user } = useAuth();
  const notifications = useApi(() => notificationService.list());

  const open = async (n: AppNotification) => {
    await notificationService.markRead(n.id);
    notifications.refetch();
    
    const isCleaner = user?.role === 'cleaner';

    if (n.type === 'photos' && n.serviceId) {
      router.push({ pathname: '/photos', params: { serviceId: n.serviceId } });
    } else if (n.type === 'billing') {
      if (!isCleaner) {
        router.push('/(tabs)/plans');
      }
    } else if (n.type === 'arrival' || n.type === 'completed') {
      if (isCleaner) {
        router.push('/(cleaner-tabs)/history');
      } else {
        router.push('/(tabs)/history');
      }
    } else if (n.type === 'general') {
      if (isCleaner) {
        router.push('/(cleaner-tabs)');
      }
    }
  };

  const markAll = async () => {
    await notificationService.markAllRead();
    notifications.refetch();
  };

  const hasUnread = (notifications.data ?? []).some((n) => !n.read);

  return (
    <Screen>
      <AppHeader
        title="Notifications"
        right={
          hasUnread ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Mark all as read" onPress={markAll} hitSlop={8}>
              <Text style={styles.markAll}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />

      {notifications.loading ? (
        <>
          <Skeleton height={72} />
          <Skeleton height={72} />
          <Skeleton height={72} />
        </>
      ) : notifications.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={notifications.error} actionLabel="Retry" onAction={notifications.refetch} />
      ) : (notifications.data ?? []).length === 0 ? (
        <EmptyState
          icon="bell-off-outline"
          title="No notifications"
          message="Arrival alerts, completed washes, and photo updates will show up here."
        />
      ) : (
        (notifications.data ?? []).map((n) => <NotificationRow key={n.id} notification={n} onPress={() => open(n)} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  markAll: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
});
