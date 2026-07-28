import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * OTP support function.
 *
 * The client now drives the happy path itself with supabase.auth.signInWithOtp
 * / verifyOtp, which yields a real refreshable session. This function only
 * covers two cases the anon client cannot do on its own:
 *
 *   action: 'send'        - retry the SMS with the service role (dev/local,
 *                           where the client call may be rate limited)
 *   action: 'dev-verify'  - the 123456 bypass. Returns a one-time `tokenHash`
 *                           that the client exchanges via verifyOtp() for a
 *                           genuine session. It never returns a raw token, and
 *                           it is disabled unless ALLOW_DEV_OTP is set.
 */
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

function normalisePhone(raw: unknown): string {
  const trimmed = (raw ?? '').toString().trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('+')) return trimmed.replace(/[^\d+]/g, '')
  const digits = trimmed.replace(/\D/g, '')
  return digits.length > 10 ? `+${digits}` : `+91${digits}`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { action, phone } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const cleanPhone = normalisePhone(phone)
    if (!cleanPhone) return json({ error: { code: 'INVALID_PHONE', message: 'Missing phone number' } }, 400)

    if (action === 'send') {
      const { error } = await supabase.auth.signInWithOtp({ phone: cleanPhone })
      if (error) {
        console.log(`[auth-otp] signInWithOtp failed for ${cleanPhone}: ${error.message}`)
        // Non-fatal: in dev the caller falls back to the bypass code.
        return json({ success: false, smsDelivered: false })
      }
      return json({ success: true, smsDelivered: true })
    }

    if (action === 'dev-verify') {
      // Default OFF. Set ALLOW_DEV_OTP=true only on dev/staging projects.
      if ((Deno.env.get('ALLOW_DEV_OTP') ?? 'false').toLowerCase() !== 'true') {
        return json({ error: { code: 'DEV_OTP_DISABLED', message: 'Incorrect OTP' } }, 400)
      }

      const { data: userList, error: listError } = await supabase.auth.admin.listUsers()
      if (listError) throw listError

      let user = userList.users.find((u) => normalisePhone(u.phone) === cleanPhone)

      if (!user) {
        const { data: created, error: createError } = await supabase.auth.admin.createUser({
          phone: cleanPhone,
          phone_confirm: true,
          email: `${cleanPhone.replace('+', '')}@carsglow.local`,
          email_confirm: true,
        })
        if (createError) throw createError
        user = created.user
      }

      // generateLink needs an email; back-fill one for phone-only accounts so
      // the magic-link exchange works.
      let email = user.email
      if (!email || email.trim().length === 0) {
        email = `${cleanPhone.replace('+', '')}@carsglow.local`
        const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
          email,
          email_confirm: true,
        })
        if (updateError) throw updateError
      }

      const { data: link, error: linkError } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email,
      })
      if (linkError) throw linkError

      return json({
        // Single-use hash; the client swaps it for a session with verifyOtp().
        tokenHash: link.properties.hashed_token,
        userId: user.id,
      })
    }

    return json({ error: { code: 'BAD_ACTION', message: 'Invalid action' } }, 400)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[auth-otp exception]:', message)
    return json({ error: { code: 'EXCEPTION', message } }, 500)
  }
})
