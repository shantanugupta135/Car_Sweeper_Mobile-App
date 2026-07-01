import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  
  try {
    const { action, phone, otp } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (action === 'send') {
      const code = "123456" // Mock OTP
      console.log(`[OTP] Generated code ${code} for phone: ${phone}`)
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (action === 'verify') {
      if (otp !== "123456") {
        return new Response(JSON.stringify({ error: { code: 'INVALID_OTP', message: 'Incorrect OTP' } }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      
      // Upsert Auth User & return session
      const { data: userList, error: listError } = await supabase.auth.admin.listUsers()
      if (listError) throw listError;
      
      let user = userList.users.find(u => u.phone === phone)
      let isNewUser = false
      if (!user) {
        isNewUser = true
        const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
          phone: phone,
          phone_confirm: true
        })
        if (createError) throw createError;
        user = newUser.user
      }

      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      const { data: tokenData, error: linkError } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email: user.email ?? `${user.id}@dummy.com`
      })
      if (linkError) throw linkError;

      return new Response(JSON.stringify({
        session: { token: tokenData.properties.action_link, user: profile || { id: user.id, phone } },
        isNewUser
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    
    return new Response(JSON.stringify({ error: 'Invalid action' }), { status: 400, headers: corsHeaders })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: { code: 'EXCEPTION', message: err.message } }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
