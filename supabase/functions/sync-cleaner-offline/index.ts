import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { jobs } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    for (const job of jobs) {
      if (job.status === 'completed') {
        const { data: record, error: recError } = await supabase.from('service_records').insert({
          vehicle_id: job.vehicleId,
          time: new Date().toLocaleTimeString(),
          type: job.requiresInterior ? 'Full Service' : 'Exterior Wash',
          status: 'completed',
          cleaner_name: 'Rajesh Kumar'
        }).select().single()

        if (recError) throw recError;

        if (job.beforeUri || job.afterUri) {
          const { error: photoError } = await supabase.from('wash_photo_sets').insert({
            service_id: record.id,
            before_url: job.beforeUri ?? '',
            after_url: job.afterUri ?? ''
          })
          if (photoError) throw photoError;
        }

        const { error: jobError } = await supabase.from('cleaning_jobs').update({
          status: 'completed',
          progress: 100
        }).eq('id', job.id)
        if (jobError) throw jobError;
      }
    }

    return new Response(JSON.stringify({ successCount: jobs.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
