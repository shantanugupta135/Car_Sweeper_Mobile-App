import { useLocalSearchParams, router } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { lightColors as colors, fonts, radius, lightShadow as shadow } from '@/constants/theme';
import { cleanerService } from '@/services';
import type { CleanerJob } from '@/types/api';

const BASE_STEPS = [
  { id: 'ext', label: 'Exterior Wash & Wipe' },
  { id: 'tire', label: 'Tire & Rim Polish' }
];
const INTERIOR_STEP = { id: 'int', label: 'Interior Vacuum & Clean' };

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  
  const [job, setJob] = useState<CleanerJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepsDone, setStepsDone] = useState<Record<string, boolean>>({});
  const [beforeUri, setBeforeUri] = useState<string | null>(null);
  const [afterUri, setAfterUri] = useState<string | null>(null);
  const [intBeforeUri, setIntBeforeUri] = useState<string | null>(null);
  const [intAfterUri, setIntAfterUri] = useState<string | null>(null);
  const [keyStatus, setKeyStatus] = useState<'guard' | 'cleaner' | 'not_handed_over'>('guard');
  
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadJob = async () => {
      setLoading(true);
      const res = await cleanerService.getTasks();
      if (!res.error) {
        // Find the job inside the grouped tasks
        let foundJob: CleanerJob | null = null;
        for (const group of res.data) {
          const matched = group.data.find(j => j.id === id);
          if (matched) {
            foundJob = matched;
            break;
          }
        }

        if (foundJob) {
          setJob(foundJob);
          // Restore draft details if any
          const draftRes = await cleanerService.getDraft(id);
          const draft = draftRes.data;
          
          setStepsDone(draft?.stepsDone || foundJob.stepsDone || {});
          setBeforeUri(draft?.beforeUri || foundJob.beforeUri);
          setAfterUri(draft?.afterUri || foundJob.afterUri);
          setIntBeforeUri(draft?.intBeforeUri || foundJob.intBeforeUri || null);
          setIntAfterUri(draft?.intAfterUri || foundJob.intAfterUri || null);
          setKeyStatus(draft?.keyStatus || foundJob.keyStatus || 'guard');
        }
      }
      setLoading(false);
    };

    loadJob();
  }, [id]);

  const saveProgressDraft = async (updates: Partial<CleanerJob>) => {
    if (!id) return;
    await cleanerService.saveDraft(id, updates);
  };

  const toggleStep = (stepId: string) => {
    const nextSteps = { ...stepsDone, [stepId]: !stepsDone[stepId] };
    setStepsDone(nextSteps);
    saveProgressDraft({ stepsDone: nextSteps });
  };

  const pickImage = async (type: 'ext_before' | 'ext_after' | 'int_before' | 'int_after') => {
    let result = await ImagePicker.launchCameraAsync({ 
      quality: 0.5,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      if (type === 'ext_before') {
        setBeforeUri(uri);
        saveProgressDraft({ beforeUri: uri });
      } else if (type === 'ext_after') {
        setAfterUri(uri);
        saveProgressDraft({ afterUri: uri });
      } else if (type === 'int_before') {
        setIntBeforeUri(uri);
        saveProgressDraft({ intBeforeUri: uri });
      } else {
        setIntAfterUri(uri);
        saveProgressDraft({ intAfterUri: uri });
      }
    }
  };

  const updateKeyStatus = (status: 'guard' | 'cleaner' | 'not_handed_over') => {
    setKeyStatus(status);
    saveProgressDraft({ keyStatus: status });
  };

  const steps = job
    ? [...BASE_STEPS.slice(0, 1), ...(job.requiresInterior ? [INTERIOR_STEP] : []), BASE_STEPS[1]]
    : BASE_STEPS;

  const allStepsDone = steps.every(s => stepsDone[s.id]);
  const interiorPhotosReady = !job?.requiresInterior || (!!intBeforeUri && !!intAfterUri);
  const canComplete = allStepsDone && !!beforeUri && !!afterUri && interiorPhotosReady;

  const handleComplete = async () => {
    if (!canComplete || !id) return;
    setSubmitting(true);

    const res = await cleanerService.completeJob(id);
    setSubmitting(false);

    if (res.error) {
      if (res.error.code === 'offline_error') {
        Alert.alert(
          'Offline Mode Enabled',
          'Wash completed successfully! Progress saved locally. It will auto-sync once you are back online.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('Error', res.error.message);
      }
    } else {
      Alert.alert('Success', 'Wash completed and logged online!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  if (loading || !job) {
    return (
      <Screen theme="light">
        <AppHeader title="Wash Details" backable theme="light" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen theme="light">
      <AppHeader title="Wash Details" backable theme="light" />
        {/* Car Details Info Block */}
        <View style={styles.infoCard}>
          <View>
            <Text style={styles.carName}>{job.vehicleName}</Text>
            <Text style={styles.carPlate}>{job.plate} • Slot {job.slot}</Text>
          </View>
          <View style={styles.societyBadge}>
            <Text style={styles.societyText}>{job.societyName}</Text>
          </View>
        </View>

        {/* Key Status Section (Only for Interior tasks) */}
        {job.requiresInterior && (
          <>
            <Text style={styles.sectionTitle}>Key Handover Status</Text>
            <View style={styles.keyContainer}>
              <TouchableOpacity 
                style={[styles.keyChip, keyStatus === 'guard' && styles.keyChipActive]}
                onPress={() => updateKeyStatus('guard')}
              >
                <Text style={[styles.keyChipText, keyStatus === 'guard' && styles.keyChipTextActive]}>
                  🔑 Guard Room
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.keyChip, keyStatus === 'cleaner' && styles.keyChipActive]}
                onPress={() => updateKeyStatus('cleaner')}
              >
                <Text style={[styles.keyChipText, keyStatus === 'cleaner' && styles.keyChipTextActive]}>
                  🏃‍♂️ With Me
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.keyChip, keyStatus === 'not_handed_over' && styles.keyChipActiveDanger]}
                onPress={() => updateKeyStatus('not_handed_over')}
              >
                <Text style={[styles.keyChipText, keyStatus === 'not_handed_over' && styles.keyChipTextActive]}>
                  ⚠️ Not Handed
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>Checklist</Text>
        <View style={styles.card}>
          {steps.map((step, idx) => {
            const isDone = !!stepsDone[step.id];
            const isInterior = step.id === 'int';
            return (
              <TouchableOpacity 
                key={step.id} 
                style={[styles.stepRow, idx === steps.length - 1 && styles.lastStepRow]}
                onPress={() => toggleStep(step.id)}
              >
                <View style={styles.stepLabelRow}>
                  {isInterior && (
                    <MaterialCommunityIcons name="car-seat" size={16} color={colors.primary} style={styles.stepIcon} />
                  )}
                  <Text style={[styles.stepText, isDone && styles.stepDone]}>{step.label}</Text>
                </View>
                <MaterialCommunityIcons 
                  name={isDone ? 'check-circle' : 'circle-outline'} 
                  size={24} 
                  color={isDone ? colors.success : colors.textMuted} 
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Exterior Photos */}
        <View style={styles.photoSectionHeader}>
          <MaterialCommunityIcons name="car-wash" size={16} color={colors.textMuted} />
          <Text style={styles.photoSectionTitle}>Exterior Photos</Text>
        </View>
        <View style={styles.photoRow}>
          <TouchableOpacity onPress={() => pickImage('ext_before')} style={styles.photoBox}>
            {beforeUri ? (
              <Image source={beforeUri} style={styles.img} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialCommunityIcons name="camera-plus" size={32} color={colors.textMuted} />
                <Text style={styles.photoLabel}>Before</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickImage('ext_after')} style={styles.photoBox}>
            {afterUri ? (
              <Image source={afterUri} style={styles.img} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialCommunityIcons name="camera-plus" size={32} color={colors.textMuted} />
                <Text style={styles.photoLabel}>After</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Interior Photos — only for interior jobs */}
        {job.requiresInterior && (
          <>
            <View style={styles.photoSectionHeader}>
              <MaterialCommunityIcons name="car-seat" size={16} color={colors.primary} />
              <Text style={[styles.photoSectionTitle, styles.photoSectionTitleInterior]}>Interior Photos</Text>
              {!intBeforeUri || !intAfterUri ? (
                <View style={styles.photoRequiredBadge}>
                  <Text style={styles.photoRequiredText}>Required</Text>
                </View>
              ) : (
                <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
              )}
            </View>
            <View style={styles.photoRow}>
              <TouchableOpacity onPress={() => pickImage('int_before')} style={[styles.photoBox, !intBeforeUri && styles.photoBoxRequired]}>
                {intBeforeUri ? (
                  <Image source={intBeforeUri} style={styles.img} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <MaterialCommunityIcons name="camera-plus" size={32} color={colors.primary} />
                    <Text style={[styles.photoLabel, styles.photoLabelRequired]}>Interior Before</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => pickImage('int_after')} style={[styles.photoBox, !intAfterUri && styles.photoBoxRequired]}>
                {intAfterUri ? (
                  <Image source={intAfterUri} style={styles.img} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <MaterialCommunityIcons name="camera-plus" size={32} color={colors.primary} />
                    <Text style={[styles.photoLabel, styles.photoLabelRequired]}>Interior After</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity 
          style={[styles.completeBtn, !canComplete && styles.completeBtnDisabled]} 
          disabled={!canComplete || submitting} 
          onPress={handleComplete}
        >
          {submitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={[styles.completeBtnText, !canComplete && styles.completeBtnTextDisabled]}>
              Complete Wash
            </Text>
          )}
        </TouchableOpacity>

    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  infoCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    ...shadow.card
  },
  carName: {
    fontSize: 18,
    fontFamily: fonts.bold,
    color: colors.text
  },
  carPlate: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    marginTop: 4
  },
  societyBadge: {
    backgroundColor: colors.borderWarm,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full
  },
  societyText: {
    fontSize: 12,
    fontFamily: fonts.semiBold,
    color: colors.primary
  },
  sectionTitle: { 
    fontSize: 16, 
    fontFamily: fonts.bold, 
    marginVertical: 12,
    color: colors.text
  },
  keyContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20
  },
  keyChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card
  },
  keyChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  keyChipActiveDanger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger
  },
  keyChipText: {
    fontSize: 12,
    fontFamily: fonts.semiBold,
    color: colors.text,
    textAlign: 'center'
  },
  keyChipTextActive: {
    color: colors.onPrimary
  },
  card: { 
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 8,
    ...shadow.card
  },
  stepRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingVertical: 16, 
    paddingHorizontal: 8,
    borderBottomWidth: 1, 
    borderColor: colors.strokeStrong 
  },
  stepLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepIcon: {
    marginRight: 6,
  },
  lastStepRow: { borderBottomWidth: 0 },
  stepText: { 
    fontSize: 16, 
    fontFamily: fonts.regular,
    color: colors.text
  },
  stepDone: { 
    color: colors.textMuted,
    textDecorationLine: 'line-through'
  },
  photoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    marginBottom: 4,
  },
  photoSectionTitle: {
    fontSize: 13,
    fontFamily: fonts.semiBold,
    color: colors.textMuted,
    flex: 1,
  },
  photoSectionTitleInterior: {
    color: colors.primary,
  },
  photoRequiredBadge: {
    backgroundColor: colors.warningSoft ?? '#FFF3CD',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  photoRequiredText: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: colors.warning,
  },
  photoRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginVertical: 8,
  },
  photoBox: { 
    width: '48%', 
    aspectRatio: 4/3, 
    backgroundColor: colors.surface, 
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.card
  },
  photoBoxRequired: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoLabel: {
    marginTop: 8,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textMuted
  },
  photoLabelRequired: {
    color: colors.primary,
  },
  img: { width: '100%', height: '100%' },
  completeBtn: { 
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: radius.full,
    alignItems: 'center',
    ...shadow.glow
  },
  completeBtnDisabled: {
    backgroundColor: colors.strokeStrong,
    shadowOpacity: 0,
    elevation: 0
  },
  completeBtnText: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 16
  },
  completeBtnTextDisabled: {
    color: colors.textMuted
  }
});
