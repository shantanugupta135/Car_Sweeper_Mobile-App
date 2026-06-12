import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius } from '@/constants/theme';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateEmail = () => setEmailError(EMAIL_RE.test(email) ? null : 'Enter a valid email address.');
  const validatePassword = () => setPasswordError(password.length >= 6 ? null : 'At least 6 characters.');

  const submit = async () => {
    validateEmail();
    validatePassword();
    if (!EMAIL_RE.test(email) || password.length < 6) return;
    setSubmitting(true);
    setFormError(null);
    const err = await login(email, password);
    setSubmitting(false);
    if (err) {
      setFormError(err);
    } else {
      router.replace('/(tabs)');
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

        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          onBlur={validateEmail}
          error={emailError}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          onBlur={validatePassword}
          error={passwordError}
          placeholder="••••••"
          secure
          autoComplete="password"
          textContentType="password"
        />

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton title="Log In" onPress={submit} loading={submitting} />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>New to CarsGlow? </Text>
          <Link href="/(auth)/signup" style={styles.switchLink}>
            Create account
          </Link>
        </View>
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
  formError: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  switchLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
});
