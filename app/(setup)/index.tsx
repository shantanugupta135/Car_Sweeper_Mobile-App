import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { vehicleService } from '@/services';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, radius } from '@/constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const VEHICLE_TYPES = [
  { id: 'hatchback' as const, label: 'Hatchback', icon: 'car-back' as const },
  { id: 'sedan' as const, label: 'Sedan', icon: 'car-sports' as const },
  { id: 'suv' as const, label: 'SUV', icon: 'car' as const },
];

export default function SetupIndex() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, completeOnboarding } = useAuth();
  
  const [step, setStep] = useState(1);

  // Step 1 Profile State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  // Step 2 Vehicle State
  const [regNumber, setRegNumber] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [type, setType] = useState<'hatchback' | 'sedan' | 'suv'>('sedan');
  const [society, setSociety] = useState('');
  const [slot, setSlot] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Societies for mock selection
  const [societies, setSocieties] = useState<string[]>([]);

  useEffect(() => {
    vehicleService.getSocieties().then((res) => {
      if (!res.error) setSocieties(res.data);
    });
  }, []);

  // Cleaners are provisioned complete by the admin portal — owner onboarding
  // (which insists on a vehicle) must never trap them.
  if (user?.role === 'cleaner') return <Redirect href="/(cleaner-tabs)" />;

  const handleNextStep = () => {
    if (!name.trim()) return setError(t('setup.errorName'));
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setError(t('setup.errorEmail'));
    setError(null);
    setStep(2);
  };

  const handleFinish = async () => {
    if (regNumber.trim().length < 4) return setError(t('setup.errorReg'));
    if (!society) return setError(t('setup.errorSociety'));
    if (!slot) return setError(t('setup.errorSlot'));

    setSubmitting(true);
    setError(null);

    // 1. Add vehicle
    const vRes = await vehicleService.add({
      name: vehicleName || `${type.toUpperCase()} - ${regNumber.slice(-4)}`,
      registrationNumber: regNumber,
      type,
      societyName: society,
      parkingSlot: slot
    });

    if (vRes.error) {
      setSubmitting(false);
      return setError(vRes.error.message);
    }

    // 2. Complete onboarding profile update. societyId is resolved from the
    //    society name by the service — never invent one here, it is a real FK.
    const err = await completeOnboarding({
      name,
      email,
      societyName: society
    });

    setSubmitting(false);
    if (err) {
      setError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <Screen scroll={false} padded={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          
          {/* Visual Step Indicator Bar */}
          <View style={styles.stepIndicatorContainer}>
            <View style={styles.stepInfoRow}>
              <Text style={styles.stepInfoLabel}>{t('setup.stepInfo', { step })}</Text>
              <Text style={styles.stepInfoTitle}>
                {step === 1 ? t('setup.personalTitle') : t('setup.vehicleTitle')}
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: step === 1 ? '50%' : '100%' }]} />
            </View>
          </View>

          <Text style={styles.headerTitle}>
            {step === 1 ? t('setup.title') : t('setup.titleVehicle')}
          </Text>

          {step === 1 && (
            <View style={styles.formBlock}>
              <TextField 
                label={t('setup.fullName')} 
                value={name} 
                onChangeText={setName} 
                placeholder="John Doe" 
                autoComplete="name"
              />
              <TextField 
                label={t('setup.email')} 
                value={email} 
                onChangeText={setEmail} 
                placeholder="john@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          )}

          {step === 2 && (
            <View style={styles.formBlock}>
              {/* Registration License Plate Input Box */}
              <View style={styles.plateInputContainer}>
                <Text style={styles.inputLabel}>{t('setup.regNum')}</Text>
                <View style={styles.plateWrapper}>
                  <View style={styles.plateIndRegion}>
                    <Text style={styles.plateIndText}>IND</Text>
                    <View style={styles.plateCircle} />
                  </View>
                  <TextInput 
                    style={styles.plateTextInput}
                    value={regNumber} 
                    onChangeText={setRegNumber} 
                    placeholder="MH 01 AB 1234" 
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                  />
                </View>
              </View>

              {/* Vehicle Type Selector Cards */}
              <View style={styles.selectorSection}>
                <Text style={styles.inputLabel}>{t('setup.type')}</Text>
                <View style={styles.selectorGrid}>
                  {VEHICLE_TYPES.map((vt) => {
                    const active = type === vt.id;
                    return (
                      <TouchableOpacity
                        key={vt.id}
                        style={[styles.selectorCard, active && styles.selectorCardActive]}
                        onPress={() => setType(vt.id)}
                      >
                        <MaterialCommunityIcons 
                          name={vt.icon} 
                          size={28} 
                          color={active ? colors.primary : colors.textMuted} 
                        />
                        <Text style={[styles.selectorCardText, active && styles.selectorCardTextActive]}>
                          {vt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <TextField 
                label={t('setup.nickname')} 
                value={vehicleName} 
                onChangeText={setVehicleName} 
                placeholder="My Car" 
              />
              
              <View style={styles.pickerRow}>
                <Text style={styles.inputLabel}>{t('setup.society')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {societies.map(s => (
                    <Text 
                      key={s} 
                      style={[styles.chip, society === s && styles.chipActive]}
                      onPress={() => setSociety(s)}
                    >
                      {s}
                    </Text>
                  ))}
                </ScrollView>
              </View>

              <TextField 
                label={t('setup.slot')} 
                value={slot} 
                onChangeText={setSlot} 
                placeholder="A-102" 
                autoCapitalize="characters"
              />
            </View>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.footer}>
            {step === 1 ? (
              <PrimaryButton title={t('setup.next')} onPress={handleNextStep} />
            ) : (
              <>
                <Text style={styles.backLink} onPress={() => setStep(1)}>{t('setup.back')}</Text>
                <PrimaryButton title={t('setup.finish')} onPress={handleFinish} loading={submitting} />
              </>
            )}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 20, flexGrow: 1 },
  stepIndicatorContainer: { marginBottom: 28 },
  stepInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  stepInfoLabel: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accent },
  stepInfoTitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  progressBarBg: { height: 4, borderRadius: 2, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, marginBottom: 24 },
  formBlock: { gap: 16 },
  inputLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 8 },
  plateInputContainer: { marginVertical: 4 },
  plateWrapper: { 
    flexDirection: 'row', 
    backgroundColor: colors.surface, 
    borderRadius: radius.sm, 
    borderWidth: 2, 
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
  },
  plateIndRegion: {
    width: 32,
    height: 52,
    backgroundColor: '#0F52BA',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 4,
    gap: 4,
  },
  plateIndText: { fontFamily: fonts.bold, fontSize: 9, color: '#FFFFFF' },
  plateCircle: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF', opacity: 0.8 },
  plateTextInput: { 
    flex: 1, 
    fontFamily: fonts.bold, 
    fontSize: 18, 
    color: colors.text, 
    letterSpacing: 1.5, 
    height: 52, 
    paddingHorizontal: 16,
  },
  selectorSection: { marginVertical: 8 },
  selectorGrid: { flexDirection: 'row', gap: 10 },
  selectorCard: { 
    flex: 1, 
    height: 76,
    borderRadius: radius.md, 
    backgroundColor: colors.surface, 
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6
  },
  selectorCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(46,158,68,0.06)'
  },
  selectorCardText: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.textMuted },
  selectorCardTextActive: { color: colors.primary },
  pickerRow: { marginVertical: 8 },
  chip: { 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 16, 
    backgroundColor: colors.surface, 
    borderWidth: 1, 
    borderColor: colors.borderWarm, 
    marginRight: 8,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    color: colors.onPrimary,
    fontFamily: fonts.semiBold,
  },
  footer: { marginTop: 'auto', paddingTop: 32 },
  errorText: { fontFamily: fonts.regular, color: colors.danger, textAlign: 'center', marginTop: 16 },
  backLink: { fontFamily: fonts.semiBold, color: colors.primary, textAlign: 'center', marginBottom: 16, padding: 8 },
});
