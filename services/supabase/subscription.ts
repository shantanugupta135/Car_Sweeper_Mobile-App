import { supabase } from './client';
import type { SubscriptionService } from '../contracts';
import type { SubscriptionPlan, UserSubscription, ApiResult } from '@/types/api';

export const supabaseSubscriptionService: SubscriptionService = {
  async getPlans(): Promise<ApiResult<SubscriptionPlan[]>> {
    const { data, error } = await supabase.from('subscription_plans').select('*');
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: data as SubscriptionPlan[] };
  },

  async getCurrent(): Promise<ApiResult<UserSubscription | null>> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

    const { data, error } = await supabase.from('user_subscriptions')
      .select('*, subscription_plans(*)')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    if (!data) return { data: null };

    const daysRemaining = Math.max(0, Math.ceil(
      (new Date(data.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    ));

    return {
      data: {
        planId: data.plan_id,
        planName: data.subscription_plans.name,
        pricePerMonthInr: data.subscription_plans.price_per_month_inr,
        active: data.active,
        daysRemaining,
        features: data.subscription_plans.features
      }
    };
  },

  async subscribe(planId: string): Promise<ApiResult<UserSubscription>> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

      // Initiate Razorpay checkout order via Edge Function
      const { data, error } = await supabase.functions.invoke('create-payment-order', {
        body: { planId }
      });
      if (error) return { error: { code: 'PAYMENT_ORDER_ERROR', message: error.message } };

      // Mock webhook confirmation callback since we're in test-mode
      // Inserts subscription directly for mock payments flow
      const { data: sub, error: subErr } = await supabase.from('user_subscriptions').upsert({
        user_id: user.id,
        plan_id: planId,
        active: true,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        razorpay_order_id: data?.orderId || `ord_${Date.now()}`
      }).select('*, subscription_plans(*)').single();

      if (subErr) return { error: { code: 'DB_ERROR', message: subErr.message } };

      return {
        data: {
          planId: sub.plan_id,
          planName: sub.subscription_plans.name,
          pricePerMonthInr: sub.subscription_plans.price_per_month_inr,
          active: sub.active,
          daysRemaining: 30,
          features: sub.subscription_plans.features
        }
      };
    } catch (err: any) {
      return { error: { code: 'EXCEPTION', message: err.message } };
    }
  }
};
