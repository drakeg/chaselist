// Vercel's daily cron calls this (see "crons" in vercel.json). It needs no secret: a call only
// sends reminders that are already due, so extra calls send nothing. Set CRON_SECRET in Vercel
// to refuse everyone else anyway.
import { sendReminders } from '../jobs/reminders.js'

export async function GET(request) {
  const secret = process.env.CRON_SECRET
  const headers = { 'Cache-Control': 'no-store' }
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ ok: false }, { status: 403, headers })
  try {
    const r = await sendReminders()
    console.log('reminders:', JSON.stringify(r))
    return Response.json({ ok: true }, { headers })
  } catch (e) {
    console.error('reminders stopped:', e.code || '', e.message)
    return Response.json({ ok: false }, { status: 500, headers })
  }
}
