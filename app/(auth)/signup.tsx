import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts } from '@/constants/theme';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string | null> = {
      name: name.trim() ? null : 'Enter your name.',
      email: EMAIL_RE.test(email) ? null : 'Enter a valid email address.',
      phone: phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a valid 10-digit mobile number.',
      password: password.length >= 6 ? null : 'At least 6 characters.',
    };
    setErrors(next);
    return Object.values(next).every((v) => v === null);
  };

  const submit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    setFormError(null);
    const err = await signup({ name, email, phone, password });
    setSubmitting(false);
    if (err) {
      setFormError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <Screen>
      <AppHeader title="Create Account" subtitle="Join CarsGlow in under a minute" />
      <TextField
        label="Full Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="Aarav Kapoor"
        autoComplete="name"
        textContentType="name"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <TextField
        label="Mobile Number"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        placeholder="+91 98xxx xxxxx"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        helper="Minimum 6 characters"
        placeholder="••••••"
        secure
        autoComplete="new-password"
        textContentType="newPassword"
      />

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <PrimaryButton title="Create Account" onPress={submit} loading={submitting} />

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Already have an account? </Text>
        <Link href="/(auth)/login" style={styles.switchLink}>
          Log in
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formError: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  switchLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
});
