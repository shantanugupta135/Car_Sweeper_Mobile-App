import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import type { SubscriptionPlan } from '@/types/api';

interface PlanCardProps {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  subscribing: boolean;
  onSubscribe: (planId: string) => void;
}

export function PlanCard({ plan, isCurrent, subscribing, onSubscribe }: PlanCardProps) {
  return (
    <Card style={[styles.card, plan.popular ? styles.popular : null]}>
      <View style={styles.head}>
        <Text style={styles.name}>{plan.name}</Text>
        {plan.popular ? <Badge label="Most Popular" tone="primary" icon="fire" /> : null}
      </View>
      <View style={styles.priceRow}>
        <Text style={styles.price}>₹{plan.pricePerMonthInr}</Text>
        <Text style={styles.period}>/month</Text>
      </View>
      <View style={styles.features}>
        {plan.features.map((f) => (
          <View key={f} style={styles.featureRow}>
            <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
            <Text style={styles.feature}>{f}</Text>
          </View>
        ))}
      </View>
      {isCurrent ? (
        <SecondaryButton title="Current Plan" onPress={() => {}} disabled icon="check" />
      ) : (
        <PrimaryButton title="Choose Plan" onPress={() => onSubscribe(plan.id)} loading={subscribing} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  popular: { borderColor: colors.primary, borderWidth: 2, borderRadius: radius.lg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8, marginBottom: 12 },
  price: { fontFamily: fonts.extraBold, fontSize: 32, color: colors.primary, fontVariant: ['tabular-nums'] },
  period: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginLeft: 2 },
  features: { gap: 8, marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  feature: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
});
