import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** Constant-time compare so a signature cannot be probed byte by byte. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Razorpay payment webhook.
 *
 * The signature check is the whole point: without it this endpoint was an
 * unauthenticated "give me a subscription" button, since it upserts
 * user_subscriptions with the service role straight from the request body.
 */
serve(async (req) => {
  try {
    const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')
    if (!secret) {
      console.error('[razorpay-webhook] RAZORPAY_WEBHOOK_SECRET is not set — rejecting')
      return json({ error: 'Webhook not configured' }, 503)
    }

    // Signature is computed over the exact raw body, so read text before JSON.
    const rawBody = await req.text()
    const signature = req.headers.get('x-razorpay-signature') ?? ''
    const expected = await hmacHex(secret, rawBody)

    if (!signature || !timingSafeEqual(signature, expected)) {
      console.warn('[razorpay-webhook] signature mismatch — dropping event')
      return json({ error: 'Invalid signature' }, 401)
    }

    const body = JSON.parse(rawBody)
    if (body.event !== 'payment.captured') return json({ received: true, ignored: body.event })

    const payment = body.payload?.payment?.entity
    const userId = payment?.notes?.userId
    const planId = payment?.notes?.planId

    if (!userId || !planId) {
      console.error('[razorpay-webhook] payment missing notes.userId/notes.planId', payment?.id)
      return json({ error: 'Payment is missing subscription notes' }, 400)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Ignore replays of a payment we have already recorded.
    const { data: seen } = await supabase
      .from('user_subscriptions')
      .select('id')
      .eq('razorpay_payment_id', payment.id)
      .maybeSingle()

    if (seen) return json({ received: true, duplicate: true })

    const today = new Date()
    const endDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)

    const { error } = await supabase.from('user_subscriptions').upsert(
      {
        user_id: userId,
        plan_id: planId,
        active: true,
        start_date: today.toISOString().slice(0, 10),
        end_date: endDate.toISOString().slice(0, 10),
        razorpay_order_id: payment.order_id,
        razorpay_payment_id: payment.id,
      },
      { onConflict: 'user_id' }
    )

    if (error) throw error

    return json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[razorpay-webhook]', message)
    return json({ error: message }, 500)
  }
})
