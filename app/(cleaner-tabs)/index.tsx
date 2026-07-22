import React, { useState, useCallback } from 'react';
import { SectionList, Text, StyleSheet, TouchableOpacity, View, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { cleanerService, notificationService } from '@/services';
import { NotificationBell } from '@/components/NotificationBell';
import type { CleanerSocietyTask } from '@/types/api';
import { lightColors as colors, fonts, lightShadow as shadow, radius } from '@/constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const OFFLINE_MODE_KEY = 'carsglow_mock_offline';

export default function Tasks() {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState<CleanerSocietyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Progress calculations
  const [totalWashes, setTotalWashes] = useState(0);
  const [completedWashes, setCompletedWashes] = useState(0);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const fetchTasks = async () => {
    setLoading(true);
    const offlineVal = await AsyncStorage.getItem(OFFLINE_MODE_KEY);
    setIsOfflineMode(offlineVal === 'true');

    const [res, unreadRes] = await Promise.all([
      cleanerService.getTasks(),
      notificationService.unreadCount()
    ]);

    if (!unreadRes.error) {
      setUnreadCount(unreadRes.data);
    }

    if (!res.error) {
      setTasks(res.data);
      
      // Calculate progress
      let total = 0;
      let completed = 0;
      let pendingSync = 0;

      res.data.forEach(group => {
        group.data.forEach(job => {
          total++;
          if (job.status === 'completed') {
            completed++;
          } else if (job.status === 'failed_sync') {
            pendingSync++;
          }
        });
      });

      setTotalWashes(total);
      setCompletedWashes(completed);
      setPendingSyncCount(pendingSync);
    }
    setLoading(false);
  };

  // Re-fetch whenever the screen gains focus to update progress & drafts
  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [])
  );

  const toggleOfflineMode = async () => {
    const nextVal = !isOfflineMode;
    await AsyncStorage.setItem(OFFLINE_MODE_KEY, nextVal ? 'true' : 'false');
    setIsOfflineMode(nextVal);
    Alert.alert(
      nextVal ? 'Offline Mode Enabled' : 'Offline Mode Disabled',
      nextVal 
        ? 'Wash completions will now fail network sync and save locally as drafts.' 
        : 'Network restored. You can now synchronize pending washes.'
    );
    fetchTasks();
  };

  const handleSync = async () => {
    if (isOfflineMode) {
      Alert.alert('Cannot Sync', 'Disable Offline Mode first before synchronizing.');
      return;
    }
    setSyncing(true);
    const res = await cleanerService.syncOfflineJobs();
    setSyncing(false);
    if (res.error) {
      Alert.alert('Sync Failed', res.error.message);
    } else {
      Alert.alert('Sync Complete', `Successfully synchronized ${res.data.successCount} washes.`);
      fetchTasks();
    }
  };

  if (loading && tasks.length === 0) {
    return (
      <Screen scroll={false} theme="light">
        <AppHeader 
          title={t('cleanerTasks.title')} 
          backable={false} 
          theme="light" 
          right={<NotificationBell unread={unreadCount} onPress={() => router.push('/notifications')} theme="light" />}
        />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll={false} theme="light">
      <AppHeader 
        title={t('cleanerTasks.title')} 
        backable={false} 
        theme="light" 
        right={<NotificationBell unread={unreadCount} onPress={() => router.push('/notifications')} theme="light" />}
      />
      
      {/* Daily Progress Dashboard */}
      <View style={styles.dashboard}>
        <View style={styles.dashRow}>
          <View>
            <Text style={styles.dashProgressTitle}>{t('cleanerTasks.subtitle')}</Text>
            <Text style={styles.dashProgressText}>
              {completedWashes + pendingSyncCount} / {totalWashes} Washed
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.offlineBtn, isOfflineMode ? styles.offlineBtnActive : styles.offlineBtnInactive]} 
            onPress={toggleOfflineMode}
          >
            <MaterialCommunityIcons 
              name={isOfflineMode ? 'cloud-off' : 'cloud-check'} 
              size={18} 
              color={isOfflineMode ? colors.onPrimary : colors.success} 
            />
            <Text style={[styles.offlineBtnText, isOfflineMode && styles.offlineActiveText]}>
              {isOfflineMode ? 'Offline Mode' : 'Online'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sync Indicator bar */}
        {pendingSyncCount > 0 && (
          <View style={styles.syncWarningRow}>
            <View style={styles.syncWarningLeft}>
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.warning} />
              <Text style={styles.syncWarningText}>{pendingSyncCount} wash(es) pending sync</Text>
            </View>
            <TouchableOpacity style={styles.syncBtn} onPress={handleSync} disabled={syncing}>
              {syncing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.syncBtnText}>Sync Now</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <SectionList
        style={styles.list}
        sections={tasks}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.header}>{title}</Text>
        )}
        renderItem={({ item }) => {
          const isDone = item.status === 'completed';
          const isPendingSync = item.status === 'failed_sync';
          
          return (
            <TouchableOpacity 
              style={[styles.card, (isDone || isPendingSync) && styles.cardCompleted]} 
              onPress={() => router.push(`/job/${item.id}`)}
            >
              <View style={styles.cardHeader}>
                <View>
                  <Text style={[styles.model, isDone && styles.modelDone]}>{item.vehicleName}</Text>
                  <Text style={styles.details}>{item.plate} • Slot {item.slot}</Text>
                </View>
                {item.requiresInterior && (
                  <View style={styles.interiorBadge}>
                    <MaterialCommunityIcons name="car-seat" size={14} color={colors.primary} />
                    <Text style={styles.interiorText}>Interior</Text>
                  </View>
                )}
              </View>

              <View style={styles.cardFooter}>
                {isDone && (
                  <View style={styles.statusRow}>
                    <MaterialCommunityIcons name="check-circle" size={18} color={colors.success} />
                    <Text style={styles.statusCompletedText}>Completed</Text>
                  </View>
                )}
                {isPendingSync && (
                  <View style={styles.statusRow}>
                    <MaterialCommunityIcons name="cloud-upload" size={18} color={colors.warning} />
                    <Text style={styles.statusWarningText}>Pending Sync</Text>
                  </View>
                )}
                {!isDone && !isPendingSync && (
                  <View style={styles.statusRow}>
                    <MaterialCommunityIcons name="circle-outline" size={18} color={colors.textMuted} />
                    <Text style={styles.statusPendingText}>Pending Wash</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={styles.listContent}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { flex: 1 },
  listContent: { paddingBottom: 24 },
  dashboard: {
    backgroundColor: colors.surface,
    padding: 16,
    marginTop: 8,
    borderRadius: radius.lg,
    ...shadow.card,
    gap: 12
  },
  dashRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  dashProgressTitle: {
    fontSize: 13,
    fontFamily: fonts.semiBold,
    color: colors.textMuted
  },
  dashProgressText: {
    fontSize: 20,
    fontFamily: fonts.extraBold,
    color: colors.text,
    marginTop: 2
  },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1
  },
  offlineBtnInactive: {
    borderColor: colors.borderWarm,
    backgroundColor: colors.background
  },
  offlineBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary
  },
  offlineBtnText: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: colors.text
  },
  offlineActiveText: {
    color: colors.onPrimary
  },
  syncWarningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderWarm,
    paddingTop: 12,
    marginTop: 4
  },
  syncWarningLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  syncWarningText: {
    fontSize: 13,
    fontFamily: fonts.semiBold,
    color: colors.warning
  },
  syncBtn: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.md
  },
  syncBtnText: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: colors.primary
  },
  header: { 
    fontSize: 16, 
    fontFamily: fonts.semiBold, 
    marginVertical: 12, 
    color: colors.text
  },
  card: { 
    padding: 16, 
    marginBottom: 12, 
    backgroundColor: colors.surface, 
    borderRadius: radius.lg, 
    ...shadow.card 
  },
  cardCompleted: {
    opacity: 0.9
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  model: { 
    fontSize: 16, 
    fontFamily: fonts.semiBold,
    color: colors.text,
    marginBottom: 4
  },
  modelDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through'
  },
  details: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textMuted
  },
  interiorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.borderWarm,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.sm
  },
  interiorText: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: colors.primary
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderWarm
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statusCompletedText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: colors.success
  },
  statusWarningText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: colors.warning
  },
  statusPendingText: {
    fontSize: 13,
    fontFamily: fonts.semiBold,
    color: colors.textMuted
  }
});
