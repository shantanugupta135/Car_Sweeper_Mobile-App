import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { StepIndicator } from '@/components/StepIndicator';
import { SelectCard } from '@/components/SelectCard';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { useApi } from '@/hooks/useApi';
import { vehicleService } from '@/services';
import { colors, fonts } from '@/constants/theme';
import type { VehicleType } from '@/types/api';

const STEPS = ['Type', 'Details', 'Location', 'Confirm'];

const VEHICLE_TYPES: { id: VehicleType; label: string; icon: 'car-side' | 'car-estate' | 'car-hatchback' | 'motorbike' }[] = [
  { id: 'sedan', label: 'Sedan', icon: 'car-side' },
  { id: 'suv', label: 'SUV', icon: 'car-estate' },
  { id: 'hatchback', label: 'Hatchback', icon: 'car-hatchback' },
  { id: 'bike', label: 'Bike', icon: 'motorbike' },
];

export default function AddCar() {
  const router = useRouter();
  const { t } = useTranslation();
  const societies = useApi(() => vehicleService.getSocieties());

  const [step, setStep] = useState(0);
  const [type, setType] = useState<VehicleType | null>(null);
  const [registration, setRegistration] = useState('');
  const [name, setName] = useState('');
  const [society, setSociety] = useState<string | null>(null);
  const [slot, setSlot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const canNext =
    (step === 0 && type !== null) ||
    (step === 1 && registration.trim().length >= 4) ||
    (step === 2 && society !== null && slot.trim().length > 0) ||
    step === 3;

  const reset = () => {
    setStep(0);
    setType(null);
    setRegistration('');
    setName('');
    setSociety(null);
    setSlot('');
    setDone(false);
    setSubmitError(null);
  };

  const submit = async () => {
    if (!type || !society) return;
    setSubmitting(true);
    setSubmitError(null);
    const res = await vehicleService.add({
      type,
      registrationNumber: registration,
      name: name || undefined,
      societyName: society,
      parkingSlot: slot,
    });
    setSubmitting(false);
    if (res.error) {
      setSubmitError(res.error.message);
    } else {
      setDone(true);
    }
  };

  const next = () => {
    if (step < 3) setStep(step + 1);
    else submit();
  };

  if (done) {
    return (
      <Screen tabBarClearance>
        <EmptyState
          icon="check-circle"
          title={t('addCar.successTitle')}
          message={t('addCar.successMsg')}
          actionLabel={t('addCar.goHomeBtn')}
          onAction={() => {
            reset();
            router.replace('/(tabs)');
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen tabBarClearance>
      {/* Header back arrow only on step 0 (pops the tab); steps 1-3 use the explicit Back button below */}
      <AppHeader title="Add Vehicle" backable={step === 0} />
      <StepIndicator steps={STEPS} current={step} />

      <View style={styles.body}>
        {step === 0 && (
          <>
            <Text style={styles.prompt}>What type of vehicle is it?</Text>
            <View style={styles.typeGrid}>
              {VEHICLE_TYPES.map((t) => (
                <SelectCard key={t.id} icon={t.icon} label={t.label} selected={type === t.id} onPress={() => setType(t.id)} />
              ))}
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.prompt}>Vehicle details</Text>
            <TextField
              label="Registration Number"
              value={registration}
              onChangeText={(v) => setRegistration(v.toUpperCase())}
              placeholder="MH 02 AB 1234"
              autoCapitalize="characters"
              helper="As printed on your number plate"
            />
            <TextField
              label="Vehicle Name (optional)"
              value={name}
              onChangeText={setName}
              placeholder="My BMW 5 Series"
            />
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.prompt}>Where is it parked?</Text>
            <Text style={styles.fieldLabel}>Society</Text>
            <View style={styles.societyList}>
              {(societies.data ?? []).map((s) => (
                <Card
                  key={s}
                  onPress={() => setSociety(s)}
                  style={[styles.societyRow, society === s ? styles.societySelected : null]}
                  accessibilityLabel={`Society ${s}`}
                >
                  <MaterialCommunityIcons
                    name={society === s ? 'radiobox-marked' : 'radiobox-blank'}
                    size={20}
                    color={society === s ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.societyText, society === s ? styles.societyTextSelected : null]}>{s}</Text>
                </Card>
              ))}
            </View>
            <TextField
              label="Parking Slot"
              value={slot}
              onChangeText={(v) => setSlot(v.toUpperCase())}
              placeholder="B2-045"
              autoCapitalize="characters"
            />
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.prompt}>Confirm details</Text>
            <Card style={styles.summary}>
              {[
                ['Type', VEHICLE_TYPES.find((t) => t.id === type)?.label ?? ''],
                ['Registration', registration],
                ['Name', name || '—'],
                ['Society', society ?? ''],
                ['Parking Slot', slot],
              ].map(([k, v]) => (
                <View key={k} style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>{k}</Text>
                  <Text style={styles.summaryValue}>{v}</Text>
                </View>
              ))}
            </Card>
            {submitError ? <Text style={styles.error}>{submitError}</Text> : null}
          </>
        )}
      </View>

      <View style={styles.actions}>
        {step > 0 && <SecondaryButton title="Back" onPress={() => setStep(step - 1)} icon="arrow-left" />}
        <View style={styles.nextWrap}>
          <PrimaryButton
            title={step === 3 ? 'Add Vehicle' : 'Continue'}
            onPress={next}
            disabled={!canNext}
            loading={submitting}
            icon={step === 3 ? 'check' : 'arrow-right'}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 24, marginBottom: 24 },
  prompt: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, textAlign: 'center', marginBottom: 16 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fieldLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 8 },
  societyList: { gap: 8, marginBottom: 16 },
  societyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  societySelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  societyText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  societyTextSelected: { fontFamily: fonts.semiBold, color: colors.primary },
  summary: { gap: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryKey: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  summaryValue: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginTop: 12, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  nextWrap: { flex: 1 },
});
