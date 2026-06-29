import { useLocalSearchParams, router } from 'expo-router';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '@/constants/theme';

const STEPS = [
  { id: 'ext', label: 'Exterior Wash & Wipe' },
  { id: 'int', label: 'Interior Vacuum' },
  { id: 'tire', label: 'Tire & Rim Polish' }
];

export default function JobDetail() {
  const { id } = useLocalSearchParams();
  const [stepsDone, setStepsDone] = useState<Record<string, boolean>>({});
  const [beforeUri, setBeforeUri] = useState<string | null>(null);
  const [afterUri, setAfterUri] = useState<string | null>(null);

  const toggleStep = (stepId: string) => setStepsDone(prev => ({ ...prev, [stepId]: !prev[stepId] }));
  
  const allStepsDone = STEPS.every(s => stepsDone[s.id]);
  const canComplete = allStepsDone && beforeUri && afterUri;

  const pickImage = async (setImage: (uri: string) => void) => {
    let result = await ImagePicker.launchCameraAsync({ 
      quality: 0.5,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const handleComplete = () => {
    if (!canComplete) return;
    Alert.alert('Success', 'Wash completed and logged!', [
      { text: 'OK', onPress: () => router.back() }
    ]);
  };

  return (
    <Screen>
      <AppHeader title="Wash Details" showBack />
      <ScrollView contentContainerStyle={styles.container}>
        
        <Text style={styles.sectionTitle}>Checklist</Text>
        <View style={styles.card}>
          {STEPS.map((step, idx) => {
            const isDone = !!stepsDone[step.id];
            return (
              <TouchableOpacity 
                key={step.id} 
                style={[styles.stepRow, idx === STEPS.length - 1 && styles.lastStepRow]}
                onPress={() => toggleStep(step.id)}
              >
                <Text style={[styles.stepText, isDone && styles.stepDone]}>{step.label}</Text>
                <MaterialCommunityIcons 
                  name={isDone ? 'check-circle' : 'circle-outline'} 
                  size={24} 
                  color={isDone ? colors.success : colors.textMuted} 
                />
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Photo Evidence</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity onPress={() => pickImage(setBeforeUri)} style={styles.photoBox}>
            {beforeUri ? (
              <Image source={beforeUri} style={styles.img} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialCommunityIcons name="camera-plus" size={32} color={colors.textMuted} />
                <Text style={styles.photoLabel}>Before</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickImage(setAfterUri)} style={styles.photoBox}>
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

        <TouchableOpacity 
          style={[styles.completeBtn, !canComplete && styles.completeBtnDisabled]} 
          disabled={!canComplete} 
          onPress={handleComplete}
        >
          <Text style={[styles.completeBtnText, !canComplete && styles.completeBtnTextDisabled]}>Complete Wash</Text>
        </TouchableOpacity>

      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  sectionTitle: { 
    fontSize: 18, 
    fontFamily: fonts.semiBold, 
    marginVertical: 12,
    color: colors.text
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
  photoRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginVertical: 16 
  },
  photoBox: { 
    width: '48%', 
    aspectRatio: 4/3, 
    backgroundColor: colors.surface, 
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow.card
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoLabel: {
    marginTop: 8,
    fontFamily: fonts.semiBold,
    color: colors.textMuted
  },
  img: { width: '100%', height: '100%' },
  completeBtn: { 
    marginTop: 32,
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
