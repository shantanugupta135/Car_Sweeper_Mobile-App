import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

/**
 * Creates a Razorpay order for the signed-in subscriber.
 *
 * Two things the previous version got wrong and that the webhook depends on:
 *   - the price is read from `subscription_plans`, not hardcoded per plan id,
 *     so a client cannot pay the basic price for the elite plan
 *   - `notes.userId` / `notes.planId` are attached to the order, which is the
 *     only way the webhook can tell whose subscription to activate
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: { code: 'UNAUTHORISED', message: 'Missing bearer token' } }, 401)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: userData, error: userError } = await supabase.auth.getUser(token)
    if (userError || !userData.user) {
      return json({ error: { code: 'UNAUTHORISED', message: 'Invalid session' } }, 401)
    }

    const { planId } = await req.json()
    const { data: plan } = await supabase
      .from('subscription_plans')
      .select('id, name, price_per_month_inr')
      .eq('id', planId)
      .maybeSingle()

    if (!plan) return json({ error: { code: 'UNKNOWN_PLAN', message: 'Unknown plan' } }, 400)

    const keyId = Deno.env.get('RAZORPAY_KEY_ID')
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')
    if (!keyId || !keySecret) {
      return json({ error: { code: 'NOT_CONFIGURED', message: 'Payments are not configured' } }, 503)
    }

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: plan.price_per_month_inr * 100, // paise
        currency: 'INR',
        receipt: `sub_${userData.user.id.slice(0, 8)}_${plan.id}`,
        notes: {
          userId: userData.user.id,
          planId: plan.id,
        },
      }),
    })

    const order = await res.json()
    if (!res.ok) {
      return json({ error: { code: 'RAZORPAY_ERROR', message: order?.error?.description ?? 'Order failed' } }, 502)
    }

    return json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      planName: plan.name,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return json({ error: { code: 'EXCEPTION', message } }, 500)
  }
})
