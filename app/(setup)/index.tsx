import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { vehicleService } from '@/services';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts } from '@/constants/theme';

export default function SetupIndex() {
  const router = useRouter();
  const { user, completeOnboarding } = useAuth();
  
  const [step, setStep] = useState(1);

  // Step 1 Profile State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  // Step 2 Vehicle State
  const [regNumber, setRegNumber] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [type] = useState<'hatchback' | 'sedan' | 'suv'>('sedan');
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

  const handleNextStep = () => {
    if (!name.trim()) return setError('Please enter your name.');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email.');
    setError(null);
    setStep(2);
  };

  const handleFinish = async () => {
    if (regNumber.trim().length < 4) return setError('Invalid registration number.');
    if (!society) return setError('Please select a society.');
    if (!slot) return setError('Please enter a parking slot.');

    setSubmitting(true);
    setError(null);

    // 1. Add vehicle
    const vRes = await vehicleService.add({
      name: vehicleName,
      registrationNumber: regNumber,
      type,
      societyName: society,
      parkingSlot: slot
    });

    if (vRes.error) {
      setSubmitting(false);
      return setError(vRes.error.message);
    }

    // 2. Complete onboarding profile update
    const err = await completeOnboarding({
      name,
      email,
      societyId: 'soc-new',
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
    <Screen scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll}>
          
          <Text style={styles.headerTitle}>
            {step === 1 ? 'Tell us about yourself' : 'Add your first vehicle'}
          </Text>

          {step === 1 && (
            <View style={styles.formBlock}>
              <TextField 
                label="Full Name" 
                value={name} 
                onChangeText={setName} 
                placeholder="John Doe" 
                autoComplete="name"
              />
              <TextField 
                label="Email Address" 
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
              <TextField 
                label="Registration Number" 
                value={regNumber} 
                onChangeText={setRegNumber} 
                placeholder="MH 01 AB 1234" 
                autoCapitalize="characters"
              />
              <TextField 
                label="Vehicle Nickname (Optional)" 
                value={vehicleName} 
                onChangeText={setVehicleName} 
                placeholder="My Car" 
              />
              <View style={styles.pickerRow}>
                <Text style={styles.label}>Society:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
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
                label="Parking Slot" 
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
              <PrimaryButton title="Next" onPress={handleNextStep} />
            ) : (
              <>
                <Text style={styles.backLink} onPress={() => setStep(1)}>Go Back</Text>
                <PrimaryButton title="Complete Setup" onPress={handleFinish} loading={submitting} />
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
  headerTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, marginBottom: 24 },
  formBlock: { gap: 16 },
  footer: { marginTop: 'auto', paddingTop: 32 },
  errorText: { fontFamily: fonts.regular, color: colors.danger, textAlign: 'center', marginTop: 16 },
  backLink: { fontFamily: fonts.semiBold, color: colors.primary, textAlign: 'center', marginBottom: 16, padding: 8 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 8 },
  pickerRow: { marginVertical: 8 },
  chipScroll: { flexDirection: 'row' },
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
  }
});
