// Supabase client with the publishable (browser-safe) key. Every table has RLS;
// see supabase/migrations. Never put a service-role key in this repo.
import { createClient } from '@supabase/supabase-js'
import { UTM, VARIANT } from './track'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://ztzyrsmkdqqxrdmguzco.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_t9DELN9lEhMv3LbuG5MwZQ_5o1_PyvO'

export const sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })

function insert(table, row, opts = {}) {
  return fetch(`${URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
    ...opts,
  })
}

// Attribution sent with sign-up. The database trigger copies it into `registrations`.
export function signupMeta(extra = {}) {
  return { utm_source: UTM.source, utm_medium: UTM.medium, utm_campaign: UTM.campaign, variant: VARIANT, ...extra }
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

// supabase-js returns { data, error }; throw so callers can use try/catch.
export async function q(promise) {
  const { data, error } = await promise
  if (error) throw error
  return data
}
