import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { useAuth } from '@/context/AuthContext';
import { cleanerService } from '@/services';
import { lightColors as colors, fonts, radius, lightShadow as shadow } from '@/constants/theme';

export default function Profile() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({ completed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadStats = useCallback(async () => {
    setLoading(true);
    const res = await cleanerService.getTasks();
    if (!res.error) {
      let total = 0;
      let completed = 0;
      res.data.forEach((group) => {
        group.data.forEach((job) => {
          total++;
          if (job.status === 'completed' || job.status === 'failed_sync') {
            completed++;
          }
        });
      });
      setStats({ completed, total });
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const handleLogout = async () => {
    setSubmitting(true);
    await logout();
    router.replace('/(auth)/login');
    setSubmitting(false);
  };

  if (!user) return null;

  return (
    <Screen theme="light" tabBarClearance>
      <AppHeader title="Profile" backable={false} theme="light" />

      {/* User Card */}
      <Card style={styles.profileCard} theme="light">
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.avatarInitials || 'C'}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>CarsGlow Cleaning Partner</Text>
        
        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoVal}>{user.phone}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoVal}>{user.email}</Text>
          </View>
        </View>
      </Card>

      <Text style={styles.sectionTitle}>{"Today's Wash Activity"}</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : (
        <View style={styles.statsGrid}>
          <Card style={styles.statBox} theme="light">
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLabel}>Assigned</Text>
          </Card>
          <Card style={styles.statBox} theme="light">
            <Text style={[styles.statNum, { color: colors.success }]}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Washed</Text>
          </Card>
          <Card style={styles.statBox} theme="light">
            <Text style={[styles.statNum, { color: colors.warning }]}>{stats.total - stats.completed}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </Card>
        </View>
      )}

      <View style={styles.logoutWrap}>
        <TouchableOpacity 
          style={[styles.logoutBtn, submitting && styles.logoutBtnDisabled]} 
          disabled={submitting} 
          onPress={handleLogout}
        >
          {submitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.logoutBtnText}>Sign Out</Text>
          )}
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 20, justifyContent: 'center', alignItems: 'center' },
  profileCard: { alignItems: 'center', paddingVertical: 24, marginBottom: 20 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 28, color: colors.primary },
  name: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  role: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, marginTop: 4 },
  infoList: { width: '100%', marginTop: 24, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  infoVal: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginBottom: 12 },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statNum: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.text },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 4 },
  logoutWrap: { marginTop: 12 },
  logoutBtn: {
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glow,
  },
  logoutBtnDisabled: {
    opacity: 0.6,
  },
  logoutBtnText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.onPrimary,
  },
});
