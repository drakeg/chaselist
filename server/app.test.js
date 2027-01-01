// End to end against a real database. Needs TEST_DATABASE_URL, a disposable one: it gets wiped.
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import nodemailer from 'nodemailer'
import pg from 'pg'
import config from '../server.config.js'
import { createApi } from './api.js'
import { closePool } from './db.js'

const URL_ = process.env.TEST_DATABASE_URL
const skip = URL_ ? false : 'TEST_DATABASE_URL is not set'
process.env.DATABASE_URL = URL_
for (const k of ['SMTP_URL', 'APP_URL', 'VERCEL_ENV', 'CRON_SECRET']) delete process.env[k]
const admin = new pg.Pool({ connectionString: URL_, max: 1 })
const sql = (q, p) => admin.query(q, p)
const handle = createApi(config)
const PW = 'correct horse'

function browser() {
  let cookie = ''
  return async (route, body = {}) => {
    const res = await handle(new Request(`http://app.test/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) }), { ip: '10.0.0.1' })
    const set = res.headers.getSetCookie()[0]
    if (set) cookie = set.split(';')[0]
    return { status: res.status, ...(await res.json()) }
  }
}
const wipe = async () => {
  await closePool()
  await sql('drop schema if exists app_auth cascade; drop schema public cascade; create schema public')
}
after(async () => { await closePool(); await admin.end() })

// The rules every install has to meet.
async function checkApp(boss) {
  const amy = browser(), bob = browser()
  const a = await amy('auth/signup', { email: 'amy@example.com', password: PW, meta: { firm_name: 'Weaver CPA', owner_name: 'Amy', plan: 'Solo', utm_source: 'reddit', variant: 'b' } })
  await bob('auth/signup', { email: 'bob@example.com', password: PW, meta: { firm_name: 'Bob LLC' } })
  const firm = (await amy('db', { table: 'firms', op: 'select' })).data[0]
  assert.deepEqual([firm.name, firm.owner_name, firm.plan], ['Weaver CPA', 'Amy', 'Solo'])
  const bobFirm = (await bob('db', { table: 'firms', op: 'select' })).data
  assert.deepEqual(bobFirm.map((f) => f.name), ['Bob LLC'], 'one firm never sees another')

  const c = (await amy('db', { table: 'clients', op: 'insert', values: { firm_id: firm.id, name: 'Dana', email: null, return_type: '1040' }, select: 'id' })).data[0]
  const items = await amy('db', { table: 'checklist_items', op: 'insert', values: ['W-2', '1099'].map((label, position) => ({ firm_id: firm.id, client_id: c.id, label, position })) })
  assert.equal(items.status, 200)
  const mine = [['eq', 'id', c.id]]
  assert.deepEqual((await bob('db', { table: 'clients', op: 'select' })).data, [])
  await bob('db', { table: 'clients', op: 'delete', filters: mine })
  await bob('db', { table: 'clients', op: 'update', values: { name: 'stolen' }, filters: mine })
  assert.equal((await bob('db', { table: 'clients', op: 'insert', values: { firm_id: firm.id, name: 'planted' } })).status, 403)
  assert.equal((await bob('db', { table: 'checklist_items', op: 'insert', values: { firm_id: bobFirm[0].id, client_id: c.id, label: 'planted' } })).status, 403)
  assert.equal((await amy('db', { table: 'clients', op: 'select', filters: mine })).data[0].name, 'Dana')
  assert.equal((await amy('db', { table: 'firms', op: 'update', values: { plan: 'Firm' }, filters: [['eq', 'id', firm.id]] })).status, 403)
  assert.match((await amy('db', { table: 'clients', op: 'insert', values: { firm_id: firm.id, name: 'x', email: 'nope' } })).error.message, /email/)

  const v = browser()
  assert.equal((await v('db', { table: 'page_views', op: 'insert', values: { path: '/', source: 'reddit', variant: 'b' }, anon: true })).status, 200)
  assert.equal((await amy('db', { table: 'removal_requests', op: 'insert', values: { email: 'amy@example.com' }, anon: true })).status, 200)
  for (const table of ['clients', 'leads', 'firms', 'profiles', 'removal_requests']) assert.equal((await v('db', { table, op: 'select' })).status, 403, table)
  assert.equal((await v('db', { table: 'leads', op: 'insert', values: { email: 'x@example.com', source: 'hero' } })).status, 403)
  for (const fn of ['admin_users', 'admin_stats']) assert.equal((await amy(`rpc/${fn}`)).status, 403)

  const users = (await boss('rpc/admin_users', { q: 'weaver' })).data
  assert.deepEqual(users.map((u) => [u.email, u.clients]), [['amy@example.com', 1]])
  assert.ok((await boss('rpc/admin_stats', { days: 30 })).data.some((r) => r.source === 'reddit' && r.views === 1 && r.registrations === 1))
  await boss('rpc/admin_set_disabled', { target: a.data.user.id, disabled: true })
  assert.equal((await amy('auth/session')).data.user, null, 'disabled at once')
  await boss('rpc/admin_set_disabled', { target: a.data.user.id, disabled: false })
  const [req] = (await boss('db', { table: 'removal_requests', op: 'select' })).data
  assert.equal((await boss('rpc/admin_handle_removal', { request_id: req.id, delete_data: true })).status, 200)
  assert.equal((await amy('auth/login', { email: 'amy@example.com', password: PW })).status, 401)
  assert.equal((await sql('select count(*)::int n from public.clients where id = $1', [c.id])).rows[0].n, 0, 'client data deleted with the account')
}

test('new install on plain PostgreSQL', { skip }, async () => {
  await wipe()
  const boss = browser()
  assert.equal((await boss('rpc/admin_exists')).data, false)
  assert.equal((await boss('auth/signup', { email: 'boss@example.com', password: PW, setup: true, meta: { firm_name: 'ChaseList' } })).status, 200)
  assert.equal((await browser()('auth/signup', { email: 'late@example.com', password: PW, setup: true })).error.code, 'setup_done')
  await checkApp(boss)
})

test('reminders: only what is due, once each, and retried when the mail server is down', { skip }, async () => {
  await wipe()
  const { sendReminders } = await import('../jobs/reminders.js')
  const { GET } = await import('../api/reminders.js')
  const mails = []
  let fail = null
  nodemailer.createTransport = () => ({ sendMail: async (m) => { if (fail) throw Object.assign(new Error('x'), fail); await new Promise((r) => { setTimeout(r, 20) }); mails.push(m) } })
  const amy = browser()
  await amy('auth/signup', { email: 'amy@example.com', password: PW, setup: true, meta: { firm_name: 'Weaver & Co' } })
  const firm = (await amy('db', { table: 'firms', op: 'select' })).data[0]
  const add = async (name, email, items) => {
    const c = (await amy('db', { table: 'clients', op: 'insert', values: { firm_id: firm.id, name, email }, select: 'id' })).data[0]
    for (const [position, [label, received_at]] of items.entries()) assert.equal((await amy('db', { table: 'checklist_items', op: 'insert', values: { firm_id: firm.id, client_id: c.id, label, position, received_at } })).status, 200)
    return c.id
  }
  const now = new Date().toISOString()
  const dana = await add('Dana', 'dana@example.com', [['W-2', null], ['ID', now], ['<1099>', null]])
  await add('Done', 'done@example.com', [['W-2', now]])
  await add('No email', null, [['W-2', null]])

  assert.ok((await sendReminders()).skipped, 'off until email is set up')
  Object.assign(process.env, { SMTP_URL: 'smtp://test', MAIL_FROM: 'ChaseList <a@example.com>', APP_URL: 'http://app.test' })
  try {
    fail = { code: 'ECONNECTION' }
    await assert.rejects(sendReminders())
    assert.equal((await GET(new Request('http://app.test/api/reminders'))).status, 500)
    assert.deepEqual((await sql('select last_reminded_at, reminder_count from public.clients where id = $1', [dana])).rows[0], { last_reminded_at: null, reminder_count: 0 }, 'still due')
    fail = null

    await Promise.all([sendReminders(), sendReminders(), sendReminders()])
    assert.equal(mails.length, 1, 'simultaneous runs send one email')
    const [m] = mails
    assert.deepEqual([m.to.address, m.replyTo.address, m.subject], ['dana@example.com', 'amy@example.com', '2 items left on your tax checklist'])
    assert.match(m.text, /- W-2\n- <1099>\n/)
    assert.match(m.html, /Weaver &amp; Co.*&lt;1099&gt;/s)
    assert.deepEqual((await amy('db', { table: 'reminder_log', op: 'select', select: 'items, status' })).data, [{ items: 2, status: 'sent' }])

    const age = (days) => sql('update public.clients set last_reminded_at = now() - make_interval(days => $2) where id = $1', [dana, days])
    await age(6); await sendReminders()
    assert.equal(mails.length, 1, 'not due yet')
    await age(8)
    await sql('update public.firms set reminders_enabled = false'); await sendReminders()
    await sql('update public.firms set reminders_enabled = true, disabled_at = now()'); await sendReminders()
    assert.equal(mails.length, 1, 'switched off or disabled')
    await sql('update public.firms set disabled_at = null')
    fail = { code: 'EENVELOPE', responseCode: 550 }
    assert.deepEqual(await sendReminders(), { sent: 0, failed: 1 })
    fail = null
    await sendReminders()
    assert.equal(mails.length, 1, 'a refused address waits')
    await sql("update public.reminder_log set sent_at = now() - interval '1 day' where status = 'failed'")
    process.env.CRON_SECRET = 's3cret'
    const cron = (authorization) => GET(new Request('http://app.test/api/reminders', { headers: { authorization } }))
    assert.equal((await cron('Bearer nope')).status, 403)
    assert.equal(mails.length, 1)
    assert.equal((await cron('Bearer s3cret')).status, 200)
    assert.equal(mails.length, 2)
  } finally { for (const k of ['SMTP_URL', 'MAIL_FROM', 'APP_URL', 'CRON_SECRET']) delete process.env[k] }
})
