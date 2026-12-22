// Emails clients about missing checklist items, sent with Resend.
// Ships switched OFF: does nothing unless RESEND_API_KEY is set and REMINDERS_ENABLED=true.
// Called by pg_cron (see migration 20261221000100) with the x-cron-secret header,
// checked against the Vault secret chaselist_cron_secret via check_cron_secret().
//
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   RESEND_API_KEY     Resend API key
//   REMINDERS_ENABLED  "true" to send
//   REMINDER_FROM      e.g. "ChaseList <reminders@yourdomain.com>" (domain verified in Resend)
//   APP_URL            optional, defaults to https://chaselist-eight.vercel.app
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2'

const env = (k: string) => Deno.env.get(k) ?? ''
const MAX_PER_RUN = 200

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function emailBody(firm: string, client: string, missing: string[]) {
  const n = missing.length
  const subject = `${n} item${n === 1 ? '' : 's'} left on your tax checklist`
  const list = missing.map((m) => `<li>${esc(m)}</li>`).join('')
  const html = `<p>Hi ${esc(client)},</p>
<p>Your checklist for ${esc(firm)} has ${n} item${n === 1 ? '' : 's'} left:</p>
<ul>${list}</ul>
<p>Reply to this email with the documents, or send them the way ${esc(firm)} asked.</p>
<p style="color:#556070;font-size:14px">Sent automatically by ChaseList for ${esc(firm)}. Reminders stop when your list is done.</p>`
  const text = `Hi ${client},\n\nYour checklist for ${firm} has ${n} item${n === 1 ? '' : 's'} left:\n${missing.map((m) => `- ${m}`).join('\n')}\n\nReply to this email with the documents.\n\nSent automatically by ChaseList for ${firm}. Reminders stop when your list is done.`
  return { subject, html, text }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 })
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
  const { data: okSecret } = await db.rpc('check_cron_secret', { s: req.headers.get('x-cron-secret') })
  if (okSecret !== true) return new Response('forbidden', { status: 403 })
  if (env('REMINDERS_ENABLED') !== 'true' || !env('RESEND_API_KEY')) {
    return Response.json({ skipped: true, reason: 'Reminders are switched off (set RESEND_API_KEY and REMINDERS_ENABLED=true).' })
  }
  const from = env('REMINDER_FROM') || 'ChaseList <onboarding@resend.dev>'

  // Firms that want reminders, are enabled, and whose owner isn't disabled.
  const { data: firms, error } = await db
    .from('firms')
    .select('id, name, reply_to, reminder_every_days, profiles!inner(email, disabled_at)')
    .eq('reminders_enabled', true)
    .is('disabled_at', null)
    .is('profiles.disabled_at', null)
  if (error) return Response.json({ error: error.message }, { status: 500 })

  let sent = 0, failed = 0
  for (const f of firms ?? []) {
    if (sent + failed >= MAX_PER_RUN) break
    const cutoff = new Date(Date.now() - f.reminder_every_days * 86400_000).toISOString()
    const { data: clients } = await db
      .from('clients')
      .select('id, name, email, last_reminded_at, reminder_count, checklist_items(label, received_at, position)')
      .eq('firm_id', f.id)
      .not('email', 'is', null)
      .or(`last_reminded_at.is.null,last_reminded_at.lt.${cutoff}`)
    for (const c of clients ?? []) {
      if (sent + failed >= MAX_PER_RUN) break
      const missing = (c.checklist_items ?? []).filter((i) => !i.received_at).sort((a, b) => a.position - b.position).map((i) => i.label)
      if (!missing.length) continue
      const firmName = f.name || 'your tax preparer'
      const { subject, html, text } = emailBody(firmName, c.name, missing)
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [c.email], reply_to: f.reply_to || (f.profiles as { email: string }).email, subject, html, text }),
      })
      const ok = res.ok
      ok ? sent++ : failed++
      await db.from('reminder_log').insert({ firm_id: f.id, client_id: c.id, items: missing.length, status: ok ? 'sent' : 'failed', error: ok ? null : (await res.text()).slice(0, 500) })
      if (ok) await db.from('clients').update({ last_reminded_at: new Date().toISOString(), reminder_count: (c.reminder_count ?? 0) + 1 }).eq('id', c.id)
    }
  }
  return Response.json({ sent, failed })
})
