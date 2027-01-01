// Emails clients about missing checklist items, over the site's own SMTP settings.
// api/reminders.js runs it on Vercel's daily cron; jobs/start.js runs it hourly elsewhere.
// Does nothing until email is set up. Running it twice is safe: each client is claimed in the
// database before the email goes out, so nobody gets two.
import nodemailer from 'nodemailer'
import { ensureReady, getPool } from '../server/db.js'
import { mailEnabled } from '../server/mail.js'

const MAX_PER_RUN = 200
const MAX_MS = 45_000

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function reminderEmail(firm, client, missing) {
  const left = `${missing.length} item${missing.length === 1 ? '' : 's'} left`
  return {
    subject: `${left} on your tax checklist`,
    html: `<p>Hi ${esc(client)},</p>
<p>Your checklist for ${esc(firm)} has ${left}:</p>
<ul>${missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
<p>Reply to this email with the documents, or send them the way ${esc(firm)} asked.</p>
<p style="color:#556070;font-size:14px">Sent automatically by ChaseList for ${esc(firm)}. Reminders stop when your list is done.</p>`,
    text: `Hi ${client},\n\nYour checklist for ${firm} has ${left}:\n${missing.map((m) => `- ${m}`).join('\n')}\n\nReply to this email with the documents, or send them the way ${firm} asked.\n\nSent automatically by ChaseList for ${firm}. Reminders stop when your list is done.`,
  }
}

// Takes the next client who is due, and marks them reminded in the same statement.
// A client whose last email was refused waits most of a day before the next try.
const CLAIM = `
  with due as (
    select c.id, c.last_reminded_at as before, f.id as firm_id, f.name as firm, coalesce(f.reply_to, p.email) as reply_to
    from public.clients c
    join public.firms f on f.id = c.firm_id
    join public.profiles p on p.id = f.owner_id
    join app_auth.users u on u.id = p.id
    where f.reminders_enabled and f.disabled_at is null and p.disabled_at is null and u.email_confirmed_at is not null
      and c.email is not null
      and (c.last_reminded_at is null or c.last_reminded_at < now() - make_interval(days => f.reminder_every_days))
      and exists (select 1 from public.checklist_items i where i.client_id = c.id and i.received_at is null)
      and not exists (select 1 from public.reminder_log l where l.client_id = c.id and l.status = 'failed' and l.sent_at > now() - interval '20 hours')
    order by c.last_reminded_at nulls first, c.created_at
    limit 1 for update of c skip locked
  )
  update public.clients c set last_reminded_at = now(), reminder_count = c.reminder_count + 1
  from due where c.id = due.id
  returning c.id, c.name, c.email, due.before, due.firm_id, due.firm, due.reply_to,
    (select array_agg(i.label order by i.position, i.created_at) from public.checklist_items i where i.client_id = c.id and i.received_at is null) as missing`

export async function sendReminders() {
  if (!mailEnabled()) return { sent: 0, failed: 0, skipped: 'email is not set up' }
  await ensureReady()
  const db = getPool()
  const smtp = nodemailer.createTransport(process.env.SMTP_URL)
  const stopAt = Date.now() + MAX_MS
  let sent = 0, failed = 0
  while (sent + failed < MAX_PER_RUN && Date.now() < stopAt) {
    const { rows: [c] } = await db.query(CLAIM)
    if (!c) break
    const log = (status, error = null) => db.query('insert into public.reminder_log (firm_id, client_id, items, status, error) values ($1, $2, $3, $4, $5)', [c.firm_id, c.id, c.missing.length, status, error])
    try {
      await smtp.sendMail({
        from: process.env.MAIL_FROM,
        to: { name: '', address: c.email },
        replyTo: { name: '', address: c.reply_to },
        ...reminderEmail(c.firm || 'your tax preparer', c.name, c.missing),
      })
    } catch (e) {
      await db.query('update public.clients set last_reminded_at = $2, reminder_count = reminder_count - 1 where id = $1', [c.id, c.before])
      // Anything but a refused address means the mail server itself is in trouble, so stop.
      if (e.code !== 'EENVELOPE') throw Object.assign(new Error('the mail server did not accept a reminder'), { code: e.code })
      await log('failed', `address refused ${e.responseCode || ''}`.trim())
      failed++
      continue
    }
    await log('sent')
    sent++
  }
  return { sent, failed }
}
