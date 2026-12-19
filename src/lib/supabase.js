// Supabase REST insert. Publishable (client-safe) key — row-level security
// allows INSERT only on `leads`; nobody can read, update or delete from the site.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://ztzyrsmkdqqxrdmguzco.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_t9DELN9lEhMv3LbuG5MwZQ_5o1_PyvO'

// Channel from ?utm_source=..., read once on load so in-page anchor jumps can't drop it.
// Cleaned to lowercase [a-z0-9._-], max 40 chars, to match the leads_source_check constraint.
function readUtmSource() {
  try {
    const raw = new URLSearchParams(window.location.search).get('utm_source') || ''
    const clean = raw.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
    return clean || null
  } catch {
    return null
  }
}
const UTM_SOURCE = readUtmSource()

// leads.source is "<form position>" or "<form position>:<utm_source>", e.g. "hero:reddit".
export function leadSource(position, utm = UTM_SOURCE) {
  return utm ? `${position}:${utm}` : position
}

export async function saveLead({ email, source, tier = null }) {
  const insert = (src) => fetch(`${URL}/rest/v1/leads`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ email, source: src, tier }),
  })
  const tagged = leadSource(source)
  let res = await insert(tagged)
  // If the database still has the old source check, keep the signup and drop the UTM.
  if (!res.ok && res.status === 400 && tagged !== source) res = await insert(source)
  if (!res.ok) throw new Error(`Lead insert failed: ${res.status}`)
}
