// Supabase REST inserts with the publishable (client-safe) key. Row-level security
// allows anonymous INSERT only on `leads`, `page_views` and `removal_requests`;
// nobody can read, update or delete from the site.
import { UTM, VARIANT } from './track'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://ztzyrsmkdqqxrdmguzco.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_t9DELN9lEhMv3LbuG5MwZQ_5o1_PyvO'

function insert(table, row, opts = {}) {
  return fetch(`${URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
    ...opts,
  })
}

// leads.source is "<form position>" or "<form position>:<utm_source>", e.g. "hero:reddit".
export function leadSource(position, utm = UTM.source) {
  return utm ? `${position}:${utm}` : position
}

export async function saveLead({ email, source, tier = null }) {
  const full = { email, tier, source: leadSource(source), medium: UTM.medium, campaign: UTM.campaign, variant: VARIANT }
  let res = await insert('leads', full)
  // Safety net: if the database rejects the extra fields (bad value or missing grant), keep the signup anyway.
  if (!res.ok && res.status >= 400 && res.status < 500) res = await insert('leads', { email, source, tier })
  if (!res.ok) throw new Error(`Lead insert failed: ${res.status}`)
}

// One row per browser session, so conversion can be read per channel and headline.
export function recordView(path = window.location.pathname) {
  try {
    const key = `cl_viewed:${path}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch { /* storage blocked: still count */ }
  insert('page_views', { path: path.slice(0, 40), source: UTM.source, medium: UTM.medium, campaign: UTM.campaign, variant: VARIANT }, { keepalive: true })
    .catch(() => {})
}

export async function saveRemovalRequest(email) {
  const res = await insert('removal_requests', { email })
  if (!res.ok) throw new Error(`Removal request failed: ${res.status}`)
}
