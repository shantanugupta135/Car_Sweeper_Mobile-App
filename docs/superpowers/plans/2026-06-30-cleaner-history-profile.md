# Cleaner Flow Enhancements and Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the redundant back button from the cleaner tasks home screen, apply the light theme to the cleaner tabs navigation bar, and implement fully functional History and Profile screens for the cleaner.

**Architecture:** We will set `backable={false}` in `<AppHeader>` on the cleaner Tasks screen. We will skin the bottom tab bar layout in light theme colors. We will implement the History screen by loading and filtering completed jobs from the existing `cleanerService.getTasks()` API and showing before/after evidence photos. We will implement the Profile screen by drawing the logged-in user context from `useAuth()`, rendering daily wash progress stats, and providing logout redirection.

**Tech Stack:** React Native, Expo Router, TypeScript, Expo Image.

## Global Constraints

- **Light theme alignment**: All cleaner screens, elements, and layout containers must load the high-contrast bright theme (`lightColors` and `lightShadow`).
- **High legibility**: Text must use high-contrast styling (`colors.text` / `#111813`) for maximum readability in dark basements.
- **Owner isolation**: Do not modify any files in the `app/(tabs)/` owner directory or owner-specific components.

---

### Task 1: Remove Back Button from Tasks Home Screen

**Files:**
- Modify: [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx)

- [ ] **Step 1: Disable back button on AppHeader**
  Open [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx) and find both `<AppHeader>` components (on lines 96 and 106). Update them to pass `backable={false}`:
  ```tsx
  <AppHeader title="Today's Tasks" backable={false} theme="light" />
  ```

- [ ] **Step 2: Verify typechecking**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: remove back button from cleaner tasks home header"`

---

### Task 2: Apply Light Theme to Cleaner Tabs Layout

**Files:**
- Modify: [app/(cleaner-tabs)/_layout.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/_layout.tsx)

- [ ] **Step 1: Import and apply light theme tokens to layout styles**
  Open [app/(cleaner-tabs)/_layout.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/_layout.tsx). Update the theme imports to use `lightColors as colors` and `lightShadow as shadow`:
  ```typescript
  import { lightColors as colors, fonts, radius, lightShadow as shadow } from '@/constants/theme';
  ```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: apply light theme styling to cleaner tab navigation bar"`

---

### Task 3: Implement Cleaner Service History Screen

**Files:**
- Modify: [app/(cleaner-tabs)/history.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/history.tsx)

- [ ] **Step 1: Replace placeholder code in history.tsx with completed task history list**
  Write a high-contrast list view using `cleanerService.getTasks()` to gather all jobs, filter by `completed` or `failed_sync` status, and render them with before/after photos.
  Replace [app/(cleaner-tabs)/history.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/history.tsx) with:

```tsx
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, Image } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { cleanerService } from '@/services';
import { lightColors as colors, fonts, radius } from '@/constants/theme';
import type { CleanerJob } from '@/types/api';

export default function History() {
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
      <AppHeader title="Service History" backable={false} theme="light" />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : completedJobs.length === 0 ? (
        <EmptyState
          icon="history"
          title="No completed washes yet"
          message="Complete assigned washes in your tasks list, and they will show up here."
        />
      ) : (
        completedJobs.map((job) => {
          const isPendingSync = job.status === 'failed_sync';
          return (
            <Card key={job.id} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.rowBody}>
                  <Text style={styles.vehicle}>{job.vehicleName}</Text>
                  <Text style={styles.plate}>{job.plate} • Slot {job.slot}</Text>
                  <Text style={styles.society}>{job.societyName}</Text>
                </View>
                <Badge 
                  label={isPendingSync ? 'Pending Sync' : 'Completed'} 
                  tone={isPendingSync ? 'warning' : 'success'} 
                  icon={isPendingSync ? 'cloud-upload' : 'check'} 
                />
              </View>

              {/* Photo Evidence Gallery */}
              {(job.beforeUri || job.afterUri) && (
                <View style={styles.photoContainer}>
                  <Text style={styles.photoTitle}>Wash Evidence</Text>
                  <View style={styles.photos}>
                    {job.beforeUri && (
                      <View style={styles.photoBox}>
                        <Image source={{ uri: job.beforeUri }} style={styles.img} />
                        <Text style={styles.photoLabel}>Before</Text>
                      </View>
                    )}
                    {job.afterUri && (
                      <View style={styles.photoBox}>
                        <Image source={{ uri: job.afterUri }} style={styles.img} />
                        <Text style={styles.photoLabel}>After</Text>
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
```

- [ ] **Step 2: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: implement completed history screen for cleaner flow"`

---

### Task 4: Implement Cleaner Profile Screen with Daily Stats and Logout

**Files:**
- Modify: [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx)

- [ ] **Step 1: Replace placeholder code in profile.tsx with user info, progress stats, and logout**
  Implement the Profile screen utilizing user details from `useAuth()`, displaying daily wash progress calculations (total, completed, pending) loaded from `cleanerService.getTasks()`, and rendering a primary logout button.
  Replace [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx) with:

```tsx
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import { cleanerService } from '@/services';
import { lightColors as colors, fonts, radius } from '@/constants/theme';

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
    setSubmitting(false);
  };

  if (!user) return null;

  return (
    <Screen theme="light" tabBarClearance>
      <AppHeader title="Profile" backable={false} theme="light" />

      {/* User Card */}
      <Card style={styles.profileCard}>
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

      <Text style={styles.sectionTitle}>Today's Wash Activity</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : (
        <View style={styles.statsGrid}>
          <Card style={styles.statBox}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLabel}>Assigned</Text>
          </Card>
          <Card style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.success }]}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Washed</Text>
          </Card>
          <Card style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.warning }]}>{stats.total - stats.completed}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </Card>
        </View>
      )}

      <View style={styles.logoutWrap}>
        <PrimaryButton 
          title="Sign Out" 
          onPress={handleLogout} 
          loading={submitting} 
          style={{ backgroundColor: colors.danger }} 
        />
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
});
```

- [ ] **Step 2: Run typecheck to verify compilation**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: implement completed profile screen for cleaner flow"`
