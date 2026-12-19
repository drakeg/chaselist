// Attribution and headline A/B test. No cookies, no IP, no fingerprinting.
// The only thing kept on the device is the headline variant (localStorage),
// so a visitor sees the same headline on every visit.

const clean = (v, max = 40) =>
  (v || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max) || null

function readUtm() {
  try {
    const q = new URLSearchParams(window.location.search)
    return { source: clean(q.get('utm_source')), medium: clean(q.get('utm_medium')), campaign: clean(q.get('utm_campaign'), 80) }
  } catch {
    return { source: null, medium: null, campaign: null }
  }
}

// Read once on load so in-page anchor jumps can't drop it.
export const UTM = readUtm()

export const VARIANTS = ['a', 'b']
const VARIANT_KEY = 'cl_headline_variant'

function pickVariant() {
  try {
    const forced = new URLSearchParams(window.location.search).get('variant')
    if (VARIANTS.includes(forced)) return forced
    const saved = localStorage.getItem(VARIANT_KEY)
    if (VARIANTS.includes(saved)) return saved
    const v = VARIANTS[Math.random() < 0.5 ? 0 : 1]
    localStorage.setItem(VARIANT_KEY, v)
    return v
  } catch {
    return 'a'
  }
}

export const VARIANT = pickVariant()
