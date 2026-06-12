import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { SelectCard } from '@/components/SelectCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { feedbackService, vehicleService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export default function Complaint() {
  const router = useRouter();
  const issues = useApi(() => feedbackService.getComplaintIssues());
  const vehicles = useApi(() => vehicleService.list());

  const [issueId, setIssueId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!issueId) {
      setError('Select an issue type first.');
      return;
    }
    const vehicleId = vehicles.data?.[0]?.id ?? '';
    setSubmitting(true);
    setError(null);
    const res = await feedbackService.submitComplaint({ issueId, description, vehicleId });
    setSubmitting(false);
    if (res.error) {
      setError(res.error.message);
    } else {
      setDone(true);
    }
  };

  if (done) {
    return (
      <Screen>
        <EmptyState
          icon="check-circle"
          title="Complaint registered"
          message="Our support team will get back to you within 24 hours. Sorry for the trouble!"
          actionLabel="Done"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Report an Issue" subtitle="We'll make it right" />

      {issues.loading ? (
        <>
          <Skeleton height={90} />
          <Skeleton height={90} />
        </>
      ) : issues.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={issues.error} actionLabel="Retry" onAction={issues.refetch} />
      ) : (
        <>
          <View style={styles.grid}>
            {(issues.data ?? []).map((issue) => (
              <SelectCard
                key={issue.id}
                icon={issue.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                label={issue.label}
                selected={issueId === issue.id}
                onPress={() => setIssueId(issue.id)}
              />
            ))}
          </View>

          <Text style={styles.sectionTitle}>Describe the issue (optional)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="What happened?"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            style={styles.input}
            accessibilityLabel="Issue description"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton title="Submit Complaint" onPress={submit} loading={submitting} disabled={!issueId} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    marginBottom: 20,
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
});
