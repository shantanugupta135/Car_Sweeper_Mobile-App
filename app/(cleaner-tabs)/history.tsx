import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, Image } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { cleanerService } from '@/services';
import { lightColors as colors, fonts, radius } from '@/constants/theme';
import type { CleanerJob } from '@/types/api';

export default function History() {
  const { t } = useTranslation();
  const [completedJobs, setCompletedJobs] = useState<CleanerJob[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    const res = await cleanerService.getTasks();
    if (!res.error) {
      // Flatten all tasks across societies and filter completed washes
      const allJobs: CleanerJob[] = [];
      res.data.forEach((group) => {
        group.data.forEach((job) => {
          if (job.status === 'completed' || job.status === 'failed_sync') {
            allJobs.push(job);
          }
        });
      });
      setCompletedJobs(allJobs);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  return (
    <Screen theme="light" tabBarClearance>
      <AppHeader title={t('cleanerHistory.title')} backable={false} theme="light" />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : completedJobs.length === 0 ? (
        <EmptyState
          icon="history"
          title={t('cleanerHistory.emptyTitle')}
          message={t('cleanerHistory.emptyMessage')}
        />
      ) : (
        completedJobs.map((job) => {
          const isPendingSync = job.status === 'failed_sync';
          return (
            <Card key={job.id} style={styles.row} theme="light">
              <View style={styles.rowTop}>
                <View style={styles.rowBody}>
                  <Text style={styles.vehicle}>{job.vehicleName}</Text>
                  <Text style={styles.plate}>{job.plate} • Slot {job.slot}</Text>
                  <Text style={styles.society}>{job.societyName}</Text>
                </View>
                <Badge 
                  label={isPendingSync ? t('common.pendingSync') : t('common.completed')} 
                  tone={isPendingSync ? 'warning' : 'success'} 
                  icon={isPendingSync ? 'cloud-upload' : 'check'} 
                />
              </View>

              {/* Photo Evidence Gallery */}
              {(job.beforeUri || job.afterUri) && (
                <View style={styles.photoContainer}>
                  <Text style={styles.photoTitle}>{t('cleanerHistory.evidence')}</Text>
                  <View style={styles.photos}>
                    {job.beforeUri && (
                      <View style={styles.photoBox}>
                        <Image source={{ uri: job.beforeUri }} style={styles.img} />
                        <Text style={styles.photoLabel}>{t('common.before')}</Text>
                      </View>
                    )}
                    {job.afterUri && (
                      <View style={styles.photoBox}>
                        <Image source={{ uri: job.afterUri }} style={styles.img} />
                        <Text style={styles.photoLabel}>{t('common.after')}</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  row: { marginBottom: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rowBody: { flex: 1, paddingRight: 8 },
  vehicle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  plate: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 4 },
  society: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.primary, marginTop: 4 },
  photoContainer: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  photoTitle: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  photos: { flexDirection: 'row', gap: 12 },
  photoBox: { width: 80, alignItems: 'center' },
  img: { width: 80, height: 60, borderRadius: radius.sm, backgroundColor: colors.canvas2 },
  photoLabel: { fontFamily: fonts.regular, fontSize: 10, color: colors.textMuted, marginTop: 4 },
});
