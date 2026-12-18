// Supabase REST insert. Publishable (client-safe) key — row-level security
// allows INSERT only on `leads`; nobody can read, update or delete from the site.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://ztzyrsmkdqqxrdmguzco.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_t9DELN9lEhMv3LbuG5MwZQ_5o1_PyvO'

export async function saveLead({ email, source, tier = null }) {
  const res = await fetch(`${URL}/rest/v1/leads`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ email, source, tier }),
  })
  if (!res.ok) throw new Error(`Lead insert failed: ${res.status}`)
}
