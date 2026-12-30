import { useCallback, useEffect, useState } from 'react'
import { api, q } from '../lib/client'
import { useAuth } from '../lib/auth'
import { Shell } from '../app/FirmApp'
import { FormError } from '../auth/AuthPages'

// The UI hides admin pages from non-admins; the database enforces it.
// Every admin_* RPC and admin read policy checks public.is_admin() server-side.

const fmt = (d) => (d ? new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-')
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '-')

function Users() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(async (text = '') => {
    try { setRows(await q(api.rpc('admin_users', { q: text }))) } catch { setError('Couldn\'t load users.') }
  }, [])
  useEffect(() => { load() }, [load])

  async function setDisabled(r, disabled) {
    if (!window.confirm(`${disabled ? 'Disable' : 'Re-enable'} ${r.email}${r.firm_name ? ` (${r.firm_name})` : ''}?`)) return
    try { await q(api.rpc('admin_set_disabled', { target: r.user_id, disabled })); load(query) } catch (e) { setError(e.message) }
  }

  return (
    <>
      <div className="page-head"><h1>Users and firms</h1></div>
      <form className="searchrow" onSubmit={(e) => { e.preventDefault(); load(query) }} role="search">
        <label htmlFor="usearch" className="sr-only">Search users and firms</label>
        <input id="usearch" type="search" placeholder="Email, firm or owner" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn btn--ghost" type="submit">Search</button>
      </form>
      <FormError>{error}</FormError>
      {rows === null ? <p className="muted">Loading…</p> : (
        <div className="table-wrap">
          <table className="ledger ledger--admin">
            <thead><tr><th>Email</th><th>Firm</th><th>Plan</th><th>Clients</th><th>Signed up</th><th>Last sign-in</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user_id}>
                  <td>{r.email}{r.is_admin && <span className="tag">admin</span>}</td>
                  <td>{r.firm_name || '-'}{r.owner_name && <span className="small muted"> · {r.owner_name}</span>}</td>
                  <td>{r.plan || '-'}</td>
                  <td>{r.clients}</td>
                  <td>{fmt(r.created_at)}</td>
                  <td>{fmt(r.last_sign_in_at)}</td>
                  <td className={r.disabled_at ? 'warn' : r.confirmed ? 'ok' : ''}>{r.disabled_at ? 'Disabled' : r.confirmed ? 'Active' : 'Unconfirmed'}</td>
                  <td>{r.user_id !== user.id && <button className="linkbtn small" onClick={() => setDisabled(r, !r.disabled_at)}>{r.disabled_at ? 'Enable' : 'Disable'}</button>}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="muted">No matches.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function Stats() {
  const [days, setDays] = useState(30)
  const [rows, setRows] = useState(null)
  useEffect(() => { api.rpc('admin_stats', { days }).then(({ data }) => setRows(data || [])) }, [days])
  const total = (rows || []).reduce((a, r) => ({ v: a.v + Number(r.views), r: a.r + Number(r.registrations) }), { v: 0, r: 0 })
  const byVariant = ['a', 'b'].map((v) => {
    const rs = (rows || []).filter((r) => r.variant === v)
    const views = rs.reduce((a, r) => a + Number(r.views), 0)
    const regs = rs.reduce((a, r) => a + Number(r.registrations), 0)
    return { v, views, regs }
  })

  return (
    <>
      <div className="page-head">
        <h1>Signups and traffic</h1>
        <div className="field field--inline">
          <label htmlFor="days">Period</label>
          <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        </div>
      </div>
      {rows === null ? <p className="muted">Loading…</p> : (
        <>
          <dl className="kpis">
            <div><dt>Front-page visits</dt><dd>{total.v}</dd></div>
            <div><dt>Registrations</dt><dd>{total.r}</dd></div>
            <div><dt>Conversion</dt><dd>{pct(total.r, total.v)}</dd></div>
            {byVariant.map((b) => <div key={b.v}><dt>Headline {b.v.toUpperCase()}</dt><dd>{pct(b.regs, b.views)}</dd><p className="small muted">{b.regs} of {b.views}</p></div>)}
          </dl>
          <div className="table-wrap">
            <table className="ledger">
              <thead><tr><th>Channel (utm_source)</th><th>Headline</th><th>Visits</th><th>Registrations</th><th>Conversion</th></tr></thead>
              <tbody>
                {rows.map((r) => <tr key={`${r.source}-${r.variant}`}><td>{r.source}</td><td>{r.variant}</td><td>{r.views}</td><td>{r.registrations}</td><td>{pct(Number(r.registrations), Number(r.views))}</td></tr>)}
                {rows.length === 0 && <tr><td colSpan={5} className="muted">No visits in this period.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="small muted panel">Visits are one per browser session on the front page. Registrations count accounts created, confirmed or not.</p>
        </>
      )}
    </>
  )
}

function Removals() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api.from('removal_requests').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])), [])
  useEffect(() => { load() }, [load])

  async function handle(r, deleteData) {
    const msg = deleteData
      ? `Delete all data for ${r.email}? This removes their founding-list rows and, if they have an account, the account and all its clients. It can't be undone.`
      : `Mark the request from ${r.email} handled without deleting anything?`
    if (!window.confirm(msg)) return
    try { await q(api.rpc('admin_handle_removal', { request_id: r.id, delete_data: deleteData })); load() } catch (e) { setError(e.message) }
  }

  return (
    <>
      <div className="page-head"><h1>Removal requests</h1><p className="muted">From the form on /privacy. The policy promises deletion within 7 days.</p></div>
      <FormError>{error}</FormError>
      {rows === null ? <p className="muted">Loading…</p> : (
        <div className="table-wrap">
          <table className="ledger">
            <thead><tr><th>Email</th><th>Received</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.email}</td>
                  <td>{fmt(r.created_at)}</td>
                  <td className={r.handled_at ? 'ok' : 'warn'}>{r.handled_at ? `Handled ${fmt(r.handled_at)}` : 'Open'}</td>
                  <td>{!r.handled_at && <span className="btnrow"><button className="linkbtn small" onClick={() => handle(r, true)}>Delete data</button><button className="linkbtn small" onClick={() => handle(r, false)}>Mark handled</button></span>}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="muted">No requests.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function csvCell(v) {
  const s = v == null ? '' : String(v)
  // Quote everything; neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}

function Founding() {
  const [rows, setRows] = useState(null)
  useEffect(() => { api.from('leads').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || [])) }, [])
  function exportCsv() {
    const cols = ['created_at', 'email', 'tier', 'source', 'medium', 'campaign', 'variant']
    const text = [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
    a.download = `chaselist-founding-list-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <div className="page-head">
        <h1>Founding list</h1>
        <p className="muted">Emails collected by the early-access form before accounts opened. {rows && `${rows.length} total.`}</p>
        {rows?.length > 0 && <button className="btn btn--ghost" onClick={exportCsv}>Export CSV</button>}
      </div>
      {rows === null ? <p className="muted">Loading…</p> : (
        <div className="table-wrap">
          <table className="ledger">
            <thead><tr><th>Email</th><th>Joined</th><th>Plan</th><th>Form and channel</th><th>Headline</th></tr></thead>
            <tbody>
              {rows.map((r) => <tr key={r.id}><td>{r.email}</td><td>{fmt(r.created_at)}</td><td>{r.tier || '-'}</td><td>{r.source}</td><td>{r.variant || '-'}</td></tr>)}
              {rows.length === 0 && <tr><td colSpan={5} className="muted">Nobody on the list.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default function Admin({ path }) {
  const { profile } = useAuth()
  if (!profile?.is_admin) return <Shell><p className="empty">Page not found.</p></Shell>
  const page = { '/admin/stats': Stats, '/admin/removals': Removals, '/admin/founding': Founding }[path] || Users
  const Page = page
  return <Shell admin><Page /></Shell>
}
