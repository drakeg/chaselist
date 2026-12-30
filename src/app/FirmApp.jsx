import { useCallback, useEffect, useState } from 'react'
import { Logo } from '../components/Icons'
import { api, auth, q } from '../lib/client'
import { useAuth } from '../lib/auth'
import { Link, navigate } from '../lib/router'
import { Field, FormError, friendly } from '../auth/AuthPages'

// Checklist templates. Labels match the landing page's examples.
export const TEMPLATES = {
  '1040': ['W-2', '1099 forms', '1098 mortgage interest', "Driver's license", 'Prior-year return'],
  '1040 + Sch C': ['W-2', '1099-NEC', 'Business income summary', 'Business expense receipts', 'Mileage log', 'Prior-year return'],
  'S-corp': ['Bank statements (12 months)', 'Payroll reports', 'Balance sheet', 'Profit and loss', 'Fixed asset purchases', 'Shareholder loans', 'Prior-year 1120-S', 'K-1 details'],
  'Monthly books': ['Bank statements', 'Credit card statements', 'Receipts', 'Sales report'],
  Blank: [],
}

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '')

function useFirm() {
  const { user } = useAuth()
  const [firm, setFirm] = useState(undefined)
  const reload = useCallback(async () => {
    setFirm(await q(api.from('firms').select('*').eq('owner_id', user.id).maybeSingle()))
  }, [user.id])
  useEffect(() => { reload().catch(() => setFirm(null)) }, [reload])
  return [firm, reload]
}

export function Shell({ children, admin = false }) {
  const { profile, signOut } = useAuth()
  async function out() { await signOut(); navigate('/', { replace: true }) }
  const here = window.location.pathname
  const tab = (to, label, exact = false) => (
    <Link to={to} aria-current={(exact ? here === to : here.startsWith(to)) ? 'page' : undefined}>{label}</Link>
  )
  return (
    <div className="shell">
      <header className="nav">
        <div className="wrap nav__inner">
          <Link to="/app" className="wordmark" aria-label="ChaseList dashboard"><Logo size={24} /><span>ChaseList</span></Link>
          <nav aria-label="App" className="shell__tabs">
            {admin
              ? <>{tab('/admin', 'Users and firms', true)}{tab('/admin/stats', 'Stats')}{tab('/admin/removals', 'Removal requests')}{tab('/admin/founding', 'Founding list')}</>
              : <>{tab('/app', 'Clients', true)}{tab('/app/firm', 'Firm')}{tab('/app/account', 'Account')}</>}
            {profile?.is_admin && (admin ? <Link to="/app">Firm app</Link> : <Link to="/admin">Admin</Link>)}
          </nav>
          <button className="btn btn--ghost btn--nav" onClick={out}>Sign out</button>
        </div>
      </header>
      <main className="wrap shell__main">{children}</main>
    </div>
  )
}

function statusOf(items) {
  const n = items.length
  const done = items.filter((i) => i.received_at).length
  if (!n) return { text: 'No items', cls: 'muted' }
  if (done === n) return { text: 'Complete', cls: 'ok' }
  return { text: `${done} of ${n} in`, cls: '' }
}

function Clients({ firm }) {
  const [clients, setClients] = useState(null)
  const [f, setF] = useState({ name: '', email: '', template: '1040' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const list = await q(api.from('clients').select('id, name, email, return_type, last_reminded_at').order('created_at', { ascending: false }))
    const items = {}
    // In groups, because one request returns 1,000 rows at most.
    const ids = list.map((c) => c.id)
    const groups = Array.from({ length: Math.ceil(ids.length / 40) }, (_, i) => ids.slice(i * 40, i * 40 + 40))
    for (const rows of await Promise.all(groups.map((g) => q(api.from('checklist_items').select('client_id, received_at').in('client_id', g))))) {
      for (const it of rows) (items[it.client_id] ??= []).push(it)
    }
    setClients(list.map((c) => ({ ...c, checklist_items: items[c.id] || [] })))
  }, [])
  useEffect(() => { load().catch(() => setClients([])) }, [load])

  async function add(e) {
    e.preventDefault()
    if (!f.name.trim()) { setError('Enter the client\'s name.'); return }
    setBusy(true)
    setError('')
    try {
      const c = await q(api.from('clients').insert({ firm_id: firm.id, name: f.name.trim(), email: f.email.trim().toLowerCase() || null, return_type: f.template === 'Blank' ? '' : f.template }).select('id').single())
      const labels = TEMPLATES[f.template]
      if (labels.length) await q(api.from('checklist_items').insert(labels.map((label, i) => ({ firm_id: firm.id, client_id: c.id, label, position: i }))))
      navigate(`/app/clients/${c.id}`)
    } catch (err) {
      setError(err.message?.includes('email') ? 'That client email doesn\'t look right.' : 'Couldn\'t add the client. Try again.')
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Clients</h1>
        <p className="muted">{firm.name || 'Your firm'}. Reminders are {firm.reminders_enabled ? `on, every ${firm.reminder_every_days} days` : 'off'}. <Link to="/app/firm">Change</Link></p>
      </div>
      <form className="addrow" onSubmit={add} noValidate>
        <Field label="Client name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Client email" type="email" hint="Reminders go here." value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <div className="field">
          <label htmlFor="tpl">Checklist</label>
          <select id="tpl" value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })}>
            {Object.keys(TEMPLATES).map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <button className="btn" type="submit" disabled={busy}>Add client</button>
      </form>
      <FormError>{error}</FormError>
      {clients === null ? <p className="muted">Loading…</p> : clients.length === 0
        ? <p className="empty">No clients yet. Add your first one above and pick a checklist template.</p>
        : (
          <div className="table-wrap">
            <table className="ledger">
              <thead><tr><th scope="col">Client</th><th scope="col">Return</th><th scope="col">Status</th><th scope="col">Last reminder</th></tr></thead>
              <tbody>
                {clients.map((c) => {
                  const s = statusOf(c.checklist_items)
                  return (
                    <tr key={c.id}>
                      <td><Link to={`/app/clients/${c.id}`}>{c.name}</Link></td>
                      <td>{c.return_type || '-'}</td>
                      <td className={s.cls}>{s.text}</td>
                      <td>{c.email ? fmtDate(c.last_reminded_at) || 'None yet' : <span className="warn">No email</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
    </>
  )
}

function ClientDetail({ id, firm }) {
  const [c, setC] = useState(undefined)
  const [items, setItems] = useState([])
  const [edit, setEdit] = useState(null)
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const client = await q(api.from('clients').select('*').eq('id', id).maybeSingle())
    setC(client)
    if (client) setItems(await q(api.from('checklist_items').select('*').eq('client_id', id).order('position').order('created_at')))
  }, [id])
  useEffect(() => { load().catch(() => setC(null)) }, [load])

  async function run(fn) {
    setError('')
    try { await fn(); await load() } catch { setError('That change didn\'t save. Try again.') }
  }
  const toggle = (it) => run(() => q(api.from('checklist_items').update({ received_at: it.received_at ? null : new Date().toISOString() }).eq('id', it.id)))
  const remove = (it) => run(() => q(api.from('checklist_items').delete().eq('id', it.id)))
  function addItem(e) {
    e.preventDefault()
    if (!label.trim()) return
    run(async () => {
      await q(api.from('checklist_items').insert({ firm_id: firm.id, client_id: id, label: label.trim(), position: items.length }))
      setLabel('')
    })
  }
  function save(e) {
    e.preventDefault()
    run(async () => {
      await q(api.from('clients').update({ name: edit.name.trim(), email: edit.email.trim().toLowerCase() || null, return_type: edit.return_type.trim() }).eq('id', id))
      setEdit(null)
    })
  }
  async function del() {
    if (!window.confirm(`Delete ${c.name} and their checklist? This can't be undone.`)) return
    await q(api.from('clients').delete().eq('id', id))
    navigate('/app')
  }

  if (c === undefined) return <p className="muted">Loading…</p>
  if (c === null) return <p>That client isn't in your firm. <Link to="/app">Back to clients</Link></p>
  const s = statusOf(items)

  return (
    <>
      <p className="small"><Link to="/app">← All clients</Link></p>
      <div className="page-head">
        <h1>{c.name}</h1>
        <p className="muted">{c.return_type || 'No return type'} · {c.email || 'no email, so no reminders'} · <span className={s.cls}>{s.text}</span>{c.last_reminded_at && ` · last reminder ${fmtDate(c.last_reminded_at)}`}</p>
      </div>

      <section className="slip slip--app" aria-label="Checklist">
        <div className="slip__head">
          <span className="slip__formno">Form CL-1</span>
          <span className="slip__title">Client document checklist</span>
          <span className="slip__year">Items<br /><b>{items.length}</b></span>
        </div>
        <ol className="slip__lines">
          {items.map((it, i) => (
            <li key={it.id} className={it.received_at ? 'is-in' : 'is-open'}>
              <span className="lbl">{i + 1}</span>
              <label className="slip__item check">
                <input type="checkbox" checked={!!it.received_at} onChange={() => toggle(it)} />
                <span>{it.label}</span>
              </label>
              <span className="typed slip__entry">{it.received_at ? `In ${fmtDate(it.received_at)}` : 'Waiting'}</span>
              <button className="linkbtn small" onClick={() => remove(it)} aria-label={`Remove ${it.label}`}>Remove</button>
            </li>
          ))}
        </ol>
        <form className="slip__add" onSubmit={addItem}>
          <label htmlFor="newitem" className="sr-only">New checklist item</label>
          <input id="newitem" placeholder="Add an item, e.g. 1099-INT" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} />
          <button className="btn btn--ghost" type="submit">Add</button>
        </form>
      </section>
      <FormError>{error}</FormError>

      <section className="panel">
        <h2>Client details</h2>
        {edit ? (
          <form className="form form--narrow" onSubmit={save} noValidate>
            <Field label="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <Field label="Email" type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
            <Field label="Return type" value={edit.return_type} onChange={(e) => setEdit({ ...edit, return_type: e.target.value })} />
            <div className="btnrow"><button className="btn" type="submit">Save</button><button type="button" className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button></div>
          </form>
        ) : (
          <div className="btnrow">
            <button className="btn btn--ghost" onClick={() => setEdit({ name: c.name, email: c.email || '', return_type: c.return_type })}>Edit details</button>
            <button className="btn btn--danger" onClick={del}>Delete client</button>
          </div>
        )}
      </section>
    </>
  )
}

function FirmSettings({ firm, reload }) {
  const [f, setF] = useState({ name: firm.name, owner_name: firm.owner_name, reply_to: firm.reply_to || '', reminders_enabled: firm.reminders_enabled, reminder_every_days: firm.reminder_every_days })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [log, setLog] = useState([])
  useEffect(() => {
    async function load() {
      const rows = await q(api.from('reminder_log').select('client_id, sent_at, items, status').order('sent_at', { ascending: false }).limit(20))
      const names = rows.length ? await q(api.from('clients').select('id, name').in('id', [...new Set(rows.map((r) => r.client_id))])) : []
      setLog(rows.map((r) => ({ ...r, clients: names.find((c) => c.id === r.client_id) })))
    }
    load().catch(() => {})
  }, [])

  async function save(e) {
    e.preventDefault()
    setMsg('')
    setError('')
    if (!f.name.trim()) { setError('Enter your firm name.'); return }
    try {
      await q(api.from('firms').update({ ...f, name: f.name.trim(), owner_name: f.owner_name.trim(), reply_to: f.reply_to.trim().toLowerCase() || null, reminder_every_days: Number(f.reminder_every_days) }).eq('id', firm.id))
      await reload()
      setMsg('Saved.')
    } catch { setError('Couldn\'t save. Check the reply-to email and try again.') }
  }

  return (
    <>
      <div className="page-head"><h1>Firm profile</h1><p className="muted">Clients see your firm name in every reminder.</p></div>
      <form className="form form--narrow" onSubmit={save} noValidate>
        <Field label="Firm name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Owner" value={f.owner_name} onChange={(e) => setF({ ...f, owner_name: e.target.value })} />
        <Field label="Reply-to email" type="email" hint="Client replies to reminders go here. Leave blank to use your sign-in email." value={f.reply_to} onChange={(e) => setF({ ...f, reply_to: e.target.value })} />
        <label className="check"><input type="checkbox" checked={f.reminders_enabled} onChange={(e) => setF({ ...f, reminders_enabled: e.target.checked })} /> <span>Email clients about missing items</span></label>
        <div className="field">
          <label htmlFor="every">Remind every</label>
          <select id="every" value={f.reminder_every_days} onChange={(e) => setF({ ...f, reminder_every_days: e.target.value })} disabled={!f.reminders_enabled}>
            {[3, 5, 7, 10, 14].map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
        </div>
        <FormError>{error}</FormError>
        {msg && <p className="small ok" role="status">{msg}</p>}
        <button className="btn" type="submit">Save firm profile</button>
      </form>
      <section className="panel">
        <h2>Recent reminders</h2>
        {log.length === 0 ? <p className="muted">No reminders sent yet.</p> : (
          <ul className="plain-list">{log.map((l, i) => <li key={i}>{fmtDate(l.sent_at)}: {l.clients?.name || 'Deleted client'}, {l.items} item{l.items === 1 ? '' : 's'} ({l.status})</li>)}</ul>
        )}
      </section>
    </>
  )
}

function Account() {
  const { user } = useAuth()
  const [email, setEmail] = useState(user.email)
  const [emailPw, setEmailPw] = useState('')
  const [pw, setPw] = useState({ current: '', next: '' })
  const [msg, setMsg] = useState({})

  async function changeEmail(e) {
    e.preventDefault()
    const { data, error } = await auth.changeEmail(email.trim().toLowerCase(), emailPw)
    if (!error) setEmailPw('')
    setMsg({ email: error ? friendly(error) : data.confirm ? 'Check your new inbox. The change finishes when you confirm the link.' : 'Email changed.' })
  }
  async function changePw(e) {
    e.preventDefault()
    if (pw.next.length < 8) { setMsg({ pw: 'Use at least 8 characters.' }); return }
    const { error } = await auth.changePassword(pw.current, pw.next)
    if (!error) setPw({ current: '', next: '' })
    setMsg({ pw: error ? friendly(error) : 'Password changed. Other devices are signed out.' })
  }

  return (
    <>
      <div className="page-head"><h1>Account</h1><p className="muted">Signed in as {user.email}.</p></div>
      <form className="form form--narrow" onSubmit={changeEmail} noValidate>
        <h2>Email</h2>
        <Field label="Sign-in email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Your password" type="password" autoComplete="current-password" value={emailPw} onChange={(e) => setEmailPw(e.target.value)} />
        {msg.email && <p className="small" role="status">{msg.email}</p>}
        <button className="btn btn--ghost" type="submit" disabled={email.trim().toLowerCase() === user.email}>Change email</button>
      </form>
      <form className="form form--narrow panel" onSubmit={changePw} noValidate>
        <h2>Password</h2>
        <Field label="Current password" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        <Field label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        {msg.pw && <p className="small" role="status">{msg.pw}</p>}
        <button className="btn btn--ghost" type="submit">Change password</button>
      </form>
      <p className="small muted panel">To close your account and delete its data, use the request form on the <Link to="/privacy">privacy page</Link>.</p>
    </>
  )
}

export default function FirmApp({ path }) {
  const { profile } = useAuth()
  const [firm, reload] = useFirm()
  let body
  if (profile?.disabled_at || firm?.disabled_at) body = <p className="empty">This account is disabled. Email support if you think that's a mistake.</p>
  else if (firm === undefined) body = <p className="muted">Loading…</p>
  else if (firm === null) body = <p className="empty">We couldn't find your firm. Sign out and back in, or contact support.</p>
  else if (path === '/app/firm') body = <FirmSettings firm={firm} reload={reload} />
  else if (path === '/app/account') body = <Account />
  else if (path.startsWith('/app/clients/')) body = <ClientDetail id={path.split('/')[3]} firm={firm} />
  else body = <Clients firm={firm} />
  return <Shell>{body}</Shell>
}
