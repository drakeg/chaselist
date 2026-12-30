// End to end against a real database. Needs TEST_DATABASE_URL, a disposable one: it gets wiped.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { after, test } from 'node:test'
import bcrypt from 'bcryptjs'
import pg from 'pg'
import config from '../server.config.js'
import { createApi } from './api.js'
import { closePool } from './db.js'

const URL_ = process.env.TEST_DATABASE_URL
const skip = URL_ ? false : 'TEST_DATABASE_URL is not set'
process.env.DATABASE_URL = URL_
for (const k of ['SMTP_URL', 'APP_URL', 'VERCEL_ENV']) delete process.env[k]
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
  await sql('drop schema if exists app_auth cascade; drop schema if exists auth cascade; drop schema public cascade; create schema public')
}
after(async () => { await closePool(); await admin.end() })

// The rules both kinds of database have to meet.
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

test('the existing Supabase database converts with accounts, passwords and clients intact', { skip }, async () => {
  await wipe()
  const dir = 'db/tests/legacy/'
  await sql(await readFile(`${dir}supabase-stub.sql`, 'utf8'))
  for (const f of (await readdir(dir)).filter((x) => /^\d/.test(x)).sort()) await sql(await readFile(dir + f, 'utf8'))
  await sql(`insert into auth.users (email, encrypted_password, email_confirmed_at, raw_user_meta_data) values ('Boss@example.com', $1, now(), '{"setup_admin":"true","firm_name":"Old firm"}')`, [await bcrypt.hash(PW, 10)])
  await sql("insert into public.clients (firm_id, name) select id, 'Old client' from public.firms")
  const boss = browser()
  assert.equal((await boss('auth/login', { email: 'boss@example.com', password: PW })).status, 200)
  assert.deepEqual((await boss('db', { table: 'clients', op: 'select', select: 'name' })).data, [{ name: 'Old client' }])
  assert.equal((await boss('db', { table: 'leads', op: 'select' })).status, 200)
  const left = await sql("select count(*)::int n from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated')")
  assert.equal(left.rows[0].n, 0, 'the old public API is closed')
  await checkApp(boss)
})
