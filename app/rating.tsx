import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { StarRating } from '@/components/StarRating';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState } from '@/components/EmptyState';
import { useApi } from '@/hooks/useApi';
import { feedbackService, historyService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';

const TAGS = ['Sparkling clean', 'On time', 'Polite & professional', 'Great attention to detail', 'Could be better'];

export default function Rating() {
  const router = useRouter();
  const { t } = useTranslation();
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();

  const records = useApi(() => historyService.list());
  const record = records.data?.find((r) => r.id === serviceId) ?? null;

  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const submit = async () => {
    if (!serviceId || stars === 0) {
      setError(t('rating.pickRatingError'));
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await feedbackService.submitRating({ serviceId, stars, tags, comment: comment || undefined });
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
          title={t('rating.successTitle')}
          message={t('rating.successMsg')}
          actionLabel={t('common.done')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title={t('rating.title')} subtitle={record ? `${record.type} · ${record.dateIso}` : undefined} />

      <Card style={styles.starsCard}>
        <Text style={styles.prompt}>{record ? t('rating.prompt', { name: record.cleanerName }) : t('rating.promptDefault')}</Text>
        <StarRating value={stars} onChange={setStars} size={40} />
      </Card>

      <Text style={styles.sectionTitle}>{t('rating.standOut')}</Text>
      <View style={styles.tagWrap}>
        {TAGS.map((tag) => {
          const selected = tags.includes(tag);
          return (
            <Pressable
              key={tag}
              accessibilityRole="button"
              accessibilityLabel={tag}
              accessibilityState={{ selected }}
              onPress={() => toggleTag(tag)}
              style={[styles.tag, selected && styles.tagSelected]}
            >
              <Text style={[styles.tagText, selected && styles.tagTextSelected]}>{tag}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>{t('rating.anythingElse')}</Text>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder={t('rating.placeholder')}
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={4}
        style={styles.comment}
        accessibilityLabel="Additional comments"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton title={t('rating.submitBtn')} onPress={submit} loading={submitting} disabled={stars === 0} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  starsCard: { alignItems: 'center', gap: 16, paddingVertical: 28, marginBottom: 24 },
  prompt: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.text, textAlign: 'center' },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  tag: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tagSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  tagText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted },
  tagTextSelected: { color: colors.primary },
  comment: {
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
