import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    const payload = await req.text()
    const body = JSON.parse(payload)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (body.event === 'payment.captured') {
      const payment = body.payload.payment.entity
      const orderId = payment.order_id
      const userId = payment.notes.userId
      const planId = payment.notes.planId

      // Update User subscription
      const { error } = await supabase.from('user_subscriptions').upsert({
        user_id: userId,
        plan_id: planId,
        active: true,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        razorpay_order_id: orderId,
        razorpay_payment_id: payment.id
      })
      if (error) throw error;
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { 'Content-Type': 'application/json' }
    })
  }
})
