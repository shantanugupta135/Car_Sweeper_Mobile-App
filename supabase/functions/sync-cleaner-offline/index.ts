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

interface IncomingJob {
  id: string
  requiresInterior?: boolean
  stepsDone?: Record<string, boolean>
  keyStatus?: string
  beforeUrl?: string | null
  afterUrl?: string | null
  intBeforeUrl?: string | null
  intAfterUrl?: string | null
  completedAtIso?: string
}

/**
 * Applies cleaner job completions (including ones captured offline).
 *
 * This runs with the service role, so it must authenticate the caller itself:
 * the previous version accepted an unauthenticated body and would insert
 * service records and photos for any vehicle id a stranger supplied.
 *
 * Every job is re-read from the database and checked against the caller's
 * society before anything is written — the client supplies job ids, never
 * vehicle ids or cleaner names.
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: { code: 'UNAUTHORISED', message: 'Missing bearer token' } }, 401)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: userData, error: userError } = await admin.auth.getUser(token)
    if (userError || !userData.user) {
      return json({ error: { code: 'UNAUTHORISED', message: 'Invalid session' } }, 401)
    }

    const { data: profile } = await admin
      .from('profiles')
      .select('id, name, role, society_id')
      .eq('id', userData.user.id)
      .maybeSingle()

    if (!profile || (profile.role !== 'cleaner' && profile.role !== 'admin')) {
      return json({ error: { code: 'FORBIDDEN', message: 'Cleaner access required' } }, 403)
    }

    const { jobs } = (await req.json()) as { jobs: IncomingJob[] }
    if (!Array.isArray(jobs)) {
      return json({ error: { code: 'BAD_REQUEST', message: 'jobs must be an array' } }, 400)
    }

    let successCount = 0
    const failures: { id: string; reason: string }[] = []

    for (const job of jobs) {
      // Authoritative read — the caller does not get to name the vehicle.
      const { data: row } = await admin
        .from('cleaning_jobs')
        .select('id, vehicle_id, status, services, service_record_id, vehicles(society_id, owner_id)')
        .eq('id', job.id)
        .maybeSingle()

      if (!row) {
        failures.push({ id: job.id, reason: 'not_found' })
        continue
      }

      const jobSociety = (row.vehicles as { society_id?: string } | null)?.society_id
      if (profile.role === 'cleaner' && jobSociety !== profile.society_id) {
        failures.push({ id: job.id, reason: 'forbidden' })
        continue
      }

      // Already reconciled by an earlier sync attempt — treat as success so the
      // device can clear it from its queue.
      if (row.status === 'completed' && row.service_record_id) {
        successCount += 1
        continue
      }

      const completedAt = job.completedAtIso ? new Date(job.completedAtIso) : new Date()
      const requiresInterior = (row.services ?? []).includes('Interior Clean')

      const { data: record, error: recordError } = await admin
        .from('service_records')
        .insert({
          vehicle_id: row.vehicle_id,
          date_iso: completedAt.toISOString().slice(0, 10),
          time: completedAt.toISOString().slice(11, 16),
          type: requiresInterior ? 'Full Service' : 'Exterior Wash',
          status: 'completed',
          cleaner_name: profile.name,
        })
        .select()
        .single()

      if (recordError) {
        failures.push({ id: job.id, reason: recordError.message })
        continue
      }

      if (job.beforeUrl || job.afterUrl) {
        const { error: photoError } = await admin.from('wash_photo_sets').insert({
          service_id: record.id,
          before_url: job.beforeUrl ?? '',
          after_url: job.afterUrl ?? '',
          taken_at_iso: completedAt.toISOString().slice(0, 10),
        })
        if (photoError) {
          failures.push({ id: job.id, reason: photoError.message })
          continue
        }
      }

      const { error: updateError } = await admin
        .from('cleaning_jobs')
        .update({
          status: 'completed',
          progress: 100,
          cleaner_id: profile.role === 'cleaner' ? profile.id : undefined,
          steps_done: job.stepsDone ?? {},
          key_status: job.keyStatus ?? null,
          before_photo_url: job.beforeUrl ?? null,
          after_photo_url: job.afterUrl ?? null,
          int_before_photo_url: job.intBeforeUrl ?? null,
          int_after_photo_url: job.intAfterUrl ?? null,
          completed_at: completedAt.toISOString().slice(11, 16),
          service_record_id: record.id,
        })
        .eq('id', job.id)

      if (updateError) {
        failures.push({ id: job.id, reason: updateError.message })
        continue
      }

      successCount += 1
    }

    return json({ successCount, failures })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[sync-cleaner-offline]', message)
    return json({ error: { code: 'EXCEPTION', message } }, 500)
  }
})
