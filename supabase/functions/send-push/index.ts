import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'

/**
 * Delivers a `notifications` row to the recipient's device.
 *
 * The database triggers write in-app notification rows, but nothing ever turned
 * them into an actual push — `profiles.expo_push_token` was collected and never
 * read. This closes that loop.
 *
 * Invoked either by the pg_net trigger (see the admin_portal migration) with
 * `{ notificationId }`, or manually with `{ notificationIds: [...] }` to
 * re-drive a backlog.
 *
 * Protected by a shared secret so it cannot be used as an open push relay:
 * callers must send `x-push-secret: $PUSH_HOOK_SECRET`.
 */
serve(async (req) => {
  try {
    const secret = Deno.env.get('PUSH_HOOK_SECRET')
    if (!secret || req.headers.get('x-push-secret') !== secret) {
      return json({ error: 'Unauthorised' }, 401)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const body = await req.json()
    const ids: string[] = body.notificationIds ?? (body.notificationId ? [body.notificationId] : [])
    if (ids.length === 0) return json({ sent: 0, reason: 'no notification ids' })

    const { data: notifications, error } = await supabase
      .from('notifications')
      .select('id, user_id, type, title, body, service_id')
      .in('id', ids)

    if (error) throw error
    if (!notifications || notifications.length === 0) return json({ sent: 0 })

    const userIds = [...new Set(notifications.map((n) => n.user_id))]
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, expo_push_token')
      .in('id', userIds)

    const tokenByUser = new Map(
      (profiles ?? [])
        .filter((p) => p.expo_push_token)
        .map((p) => [p.id, p.expo_push_token as string])
    )

    const messages = notifications
      .filter((n) => tokenByUser.has(n.user_id))
      .map((n) => ({
        to: tokenByUser.get(n.user_id),
        sound: 'default',
        title: n.title,
        body: n.body,
        channelId: 'carsglow-alerts',
        // NotificationContext reads these to deep-link on tap.
        data: { type: n.type, serviceId: n.service_id ?? undefined, notificationId: n.id },
      }))

    if (messages.length === 0) return json({ sent: 0, reason: 'no registered devices' })

    // Expo accepts up to 100 messages per request.
    let sent = 0
    for (let i = 0; i < messages.length; i += 100) {
      const chunk = messages.slice(i, i + 100)
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk),
      })

      const result = await response.json()
      if (!response.ok) {
        console.error('[send-push] Expo rejected batch:', JSON.stringify(result))
        continue
      }

      // Drop tokens Expo reports as dead so we stop pushing to them.
      const tickets = result.data ?? []
      tickets.forEach((ticket: any, index: number) => {
        if (ticket.status === 'ok') {
          sent += 1
        } else if (ticket.details?.error === 'DeviceNotRegistered') {
          const deadToken = chunk[index].to
          void supabase.from('profiles').update({ expo_push_token: null }).eq('expo_push_token', deadToken)
        }
      })
    }

    return json({ sent, attempted: messages.length })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[send-push]', message)
    return json({ error: message }, 500)
  }
})
