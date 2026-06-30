import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { PlanCard } from '@/components/PlanCard';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { subscriptionService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function Plans() {
  const { t } = useTranslation();
  const plans = useApi(() => subscriptionService.getPlans());
  const current = useApi(() => subscriptionService.getCurrent());
  const [subscribingId, setSubscribingId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const subscribe = async (planId: string) => {
    setSubscribingId(planId);
    setConfirmation(null);
    const res = await subscriptionService.subscribe(planId);
    setSubscribingId(null);
    if (!res.error) {
      setConfirmation(`You're now on ${res.data.planName}. Happy shining!`);
      current.refetch();
    }
  };

  return (
    <Screen tabBarClearance>
      <AppHeader title={t('ownerPlans.title')} subtitle={t('ownerPlans.subtitle')} backable={false} />

      {current.data && (
        <Card style={styles.currentCard}>
          <MaterialCommunityIcons name="shield-check" size={22} color={colors.success} />
          <View style={styles.currentBody}>
            <Text style={styles.currentTitle}>
              {t('ownerPlans.activePlan', { name: current.data.planName, price: current.data.pricePerMonthInr })}
            </Text>
            <Text style={styles.currentSub}>{t('ownerPlans.daysRemaining', { days: current.data.daysRemaining })}</Text>
          </View>
        </Card>
      )}

      {confirmation && (
        <Card style={styles.confirmCard}>
          <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} />
          <Text style={styles.confirmText}>{confirmation}</Text>
        </Card>
      )}

      {plans.loading ? (
        <>
          <Skeleton height={260} />
          <Skeleton height={260} />
        </>
      ) : plans.error ? (
        <EmptyState icon="wifi-off" title={t('ownerPlans.errPlansTitle')} message={plans.error} actionLabel={t('common.retry')} onAction={plans.refetch} />
      ) : (
        (plans.data ?? []).map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isCurrent={current.data?.planId === plan.id}
            subscribing={subscribingId === plan.id}
            onSubscribe={subscribe}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  currentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
    marginBottom: 16,
  },
  currentBody: { flex: 1 },
  currentTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  currentSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  confirmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
    marginBottom: 16,
  },
  confirmText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.success },
});
