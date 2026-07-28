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

function normalisePhone(raw: unknown): string {
  const trimmed = (raw ?? '').toString().trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('+')) return trimmed.replace(/[^\d+]/g, '')
  const digits = trimmed.replace(/\D/g, '')
  return digits.length > 10 ? `+${digits}` : `+91${digits}`
}

/**
 * Creates a cleaner's login on behalf of an admin.
 *
 * Creating an `auth.users` row is the single thing the admin portal cannot do
 * through RLS, so it lives here — where Supabase injects
 * SUPABASE_SERVICE_ROLE_KEY automatically and the key never has to be copied
 * into the web app's environment.
 *
 * The caller's JWT is re-verified here; being able to reach this function is
 * not authorisation, having `role = 'admin'` is.
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: { code: 'UNAUTHORISED', message: 'Missing bearer token' } }, 401)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: userData, error: userError } = await admin.auth.getUser(token)
    if (userError || !userData.user) {
      return json({ error: { code: 'UNAUTHORISED', message: 'Invalid session' } }, 401)
    }

    const { data: caller } = await admin
      .from('profiles')
      .select('id, role')
      .eq('id', userData.user.id)
      .maybeSingle()

    if (!caller || caller.role !== 'admin') {
      return json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } }, 403)
    }

    const body = await req.json()
    const phone = normalisePhone(body.phone)
    const fullName = (body.fullName ?? '').toString().trim()
    const societyId = body.assignedSocietyId

    if (!phone || phone.replace(/\D/g, '').length < 10) {
      return json({ error: { code: 'INVALID_PHONE', message: 'Enter a valid 10-digit mobile number.' } }, 400)
    }
    if (!fullName) {
      return json({ error: { code: 'INVALID_NAME', message: 'Full name is required.' } }, 400)
    }

    const { data: society } = await admin.from('societies').select('id').eq('id', societyId).maybeSingle()
    if (!society) {
      return json({ error: { code: 'UNKNOWN_SOCIETY', message: 'That society no longer exists.' } }, 400)
    }

    // Reuse an account that already exists for this number.
    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id, role')
      .eq('phone', phone)
      .maybeSingle()

    if (existingProfile && existingProfile.role === 'owner') {
      return json(
        { error: { code: 'PHONE_IN_USE', message: 'That number already belongs to a subscriber account.' } },
        409
      )
    }

    let userId: string | undefined = existingProfile?.id

    if (!userId) {
      // The derived email lets the magic-link OTP fallback work for staff too.
      const derivedEmail = `${phone.replace('+', '')}@carsglow.local`
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        phone,
        phone_confirm: true,
        email: derivedEmail,
        email_confirm: true,
        user_metadata: { role: 'cleaner', full_name: fullName },
      })

      if (createError) {
        // Auth user exists without a profile — adopt it rather than failing.
        const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
        const match = list?.users.find((u) => normalisePhone(u.phone ?? '') === phone)
        if (!match) return json({ error: { code: 'CREATE_FAILED', message: createError.message } }, 400)
        userId = match.id
      } else {
        userId = created.user.id
      }
    }

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .upsert(
        {
          id: userId,
          name: fullName,
          phone,
          role: 'cleaner',
          society_id: society.id,
          status: body.status ?? 'active',
          assigned_towers: body.assignedTowers ?? [],
          max_daily_capacity: Number(body.maxDailyCapacity) || 30,
          access_pin: body.accessPin ?? null,
          joined_date: new Date().toISOString().slice(0, 10),
        },
        { onConflict: 'id' }
      )
      .select('*, societies(name)')
      .single()

    if (profileError) return json({ error: { code: 'DB_ERROR', message: profileError.message } }, 400)

    return json({ profile })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[admin-provision-cleaner]', message)
    return json({ error: { code: 'EXCEPTION', message } }, 500)
  }
})
