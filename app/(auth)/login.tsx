import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth, type SignInResult } from '@/context/AuthContext';
import { colors, fonts, radius } from '@/constants/theme';

/**
 * Land the user in the tree that matches the role on their profile.
 * A cleaner provisioned from the admin portal already has a complete profile,
 * so they go straight to the cleaner tabs and never see owner onboarding.
 */
function destinationFor({ isNewUser, role }: SignInResult) {
  if (role === 'cleaner') return '/(cleaner-tabs)' as const;
  if (isNewUser) return '/(setup)' as const;
  return '/(tabs)' as const;
}

export default function Login() {
  const router = useRouter();
  const { sendOtp, verifyOtp, googleLogin } = useAuth();
  
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validatePhone = () => setPhoneError(phone.replace(/\D/g, '').length === 10 ? null : 'Enter a valid 10-digit number.');
  const validateOtp = () => setOtpError(otp.length === 6 ? null : 'Enter the 6-digit OTP.');

  const handleSendOtp = async () => {
    validatePhone();
    if (phone.replace(/\D/g, '').length !== 10) return;
    setSubmitting(true);
    setFormError(null);
    const err = await sendOtp(phone);
    setSubmitting(false);
    if (err) {
      setFormError(err);
    } else {
      setStep('otp');
    }
  };

  const handleVerifyOtp = async () => {
    validateOtp();
    if (otp.length !== 6) return;
    setSubmitting(true);
    setFormError(null);
    const result = await verifyOtp(phone, otp);
    setSubmitting(false);
    if (result.error) {
      setFormError(result.error);
    } else {
      router.replace(destinationFor(result));
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    setFormError(null);
    const result = await googleLogin();
    setSubmitting(false);
    if (result.error) {
      setFormError(result.error);
    } else {
      router.replace(destinationFor(result));
    }
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <MaterialCommunityIcons name="car-wash" size={36} color={colors.onPrimary} />
          </View>
          <Text style={styles.brand}>CarsGlow</Text>
          <Text style={styles.tagline}>Daily doorstep car care</Text>
        </View>

        {step === 'phone' ? (
          <>
            <TextField
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              onBlur={validatePhone}
              error={phoneError}
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              autoCapitalize="none"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
            {formError ? <Text style={styles.formError}>{formError}</Text> : null}
            <PrimaryButton title="Send OTP" onPress={handleSendOtp} loading={submitting} />
          </>
        ) : (
          <>
            <Text style={styles.contextText}>OTP sent to {phone}</Text>
            <TextField
              label="OTP"
              value={otp}
              onChangeText={setOtp}
              onBlur={validateOtp}
              error={otpError}
              placeholder="123456"
              keyboardType="number-pad"
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
            />
            {formError ? <Text style={styles.formError}>{formError}</Text> : null}
            <PrimaryButton title="Verify OTP" onPress={handleVerifyOtp} loading={submitting} />
            <View style={styles.switchRow}>
              <Text style={styles.switchText} onPress={() => setStep('phone')}>Change Phone Number</Text>
            </View>
          </>
        )}

        {step === 'phone' && (
          <View style={styles.socialContainer}>
            <Text style={styles.orText}>OR</Text>
            <PrimaryButton 
              title="Continue with Google" 
              onPress={handleGoogleLogin} 
              loading={submitting} 
              icon="google" 
            />
          </View>
        )}

      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 36 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: { fontFamily: fonts.extraBold, fontSize: 28, color: colors.text },
  tagline: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginTop: 4 },
  contextText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text, marginBottom: 16, textAlign: 'center' },
  formError: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  socialContainer: { marginTop: 32, borderTopWidth: 1, borderTopColor: colors.borderWarm, paddingTop: 32 },
  orText: { position: 'absolute', top: -10, alignSelf: 'center', backgroundColor: colors.background, paddingHorizontal: 8, color: colors.textMuted, fontFamily: fonts.semiBold },
});
