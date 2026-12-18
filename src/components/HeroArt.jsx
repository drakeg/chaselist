// Code-drawn hero: a tidy desk in morning light — laptop showing a checklist
// dashboard with green checks, a short stack of manila client folders beside it.
const rows = [
  { name: 'Dana M.', meta: '1040 + Sch C', done: 3, total: 5 },
  { name: 'R. Patel', meta: '1040', done: 4, total: 4 },
  { name: 'Okafor LLC', meta: 'S-corp', done: 6, total: 8 },
  { name: 'J. Brennan', meta: '1040', done: 5, total: 5 },
  { name: 'Lin & Co.', meta: 'Monthly books', done: 2, total: 6 },
]

export default function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 520 460" role="img"
      aria-label="Laptop on a tidy desk showing a ChaseList dashboard with green checkmarks, beside a stack of manila client folders">
      <defs>
        <radialGradient id="light">
          <stop offset="0" stopColor="var(--border)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--border)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="screen"><rect x="62" y="62" width="320" height="206" rx="4" /></clipPath>
      </defs>

      {/* morning light + window mullions */}
            <circle cx="438" cy="89" r="120" fill="url(#light)" />
      <g stroke="var(--border)" strokeWidth="1">
        <rect x="372" y="14" width="132" height="150" rx="8" fill="var(--surface)" />
        <path d="M438 14v150M372 89h132" />
      </g>

      {/* desk */}
      <rect x="0" y="340" width="520" height="120" rx="8" fill="var(--border)" opacity=".55" />
      {/* ledger rules on desk pad */}
      <g opacity=".6">
        <rect x="24" y="366" width="250" height="78" rx="4" fill="var(--surface)" stroke="var(--border)" />
        {[384, 400, 416, 432].map((y) => <path key={y} d={`M36 ${y}H262`} stroke="var(--border)" />)}
        <path d="M200 366v78M232 366v78" stroke="var(--accent)" strokeOpacity=".35" />
      </g>

      {/* laptop */}
      <rect x="50" y="50" width="344" height="230" rx="10" fill="var(--text-primary)" />
      <rect x="62" y="62" width="320" height="206" rx="4" fill="var(--surface)" />
      <g clipPath="url(#screen)" fontFamily="Inter, sans-serif">
        <rect x="62" y="62" width="320" height="28" fill="var(--background)" />
        <path d="M62 90H382" stroke="var(--border)" />
        <text x="76" y="80" fontSize="10" fontWeight="600" fill="var(--text-primary)">Busy season · 42 clients</text>
        <rect x="300" y="70" width="70" height="12" rx="6" fill="var(--accent)" opacity=".12" />
        <text x="335" y="79" fontSize="7.5" fill="var(--accent)" textAnchor="middle" fontWeight="600">31 complete</text>
        {rows.map((r, i) => {
          const y = 100 + i * 33
          const complete = r.done === r.total
          return (
            <g key={r.name}>
              {complete ? (
                <g>
                  <circle cx="84" cy={y + 12} r="8" fill="var(--accent)" />
                  <path d={`M80 ${y + 12}l3 3 5-5.5`} stroke="var(--text-on-accent)" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              ) : (
                <circle cx="84" cy={y + 12} r="7.25" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
              )}
              <text x="100" y={y + 10} fontSize="9.5" fontWeight="600" fill="var(--text-primary)">{r.name}</text>
              <text x="100" y={y + 21} fontSize="7.5" fill="var(--text-muted)">{r.meta}</text>
              <rect x="220" y={y + 8} width="110" height="6" rx="3" fill="var(--border)" />
              <rect x="220" y={y + 8} width={(110 * r.done) / r.total} height="6" rx="3" fill={complete ? 'var(--accent)' : 'var(--text-muted)'} opacity={complete ? 1 : 0.55} />
              <text x="370" y={y + 14} fontSize="8" textAnchor="end" fill="var(--text-muted)">{r.done}/{r.total}</text>
              <path d={`M70 ${y + 29}H374`} stroke="var(--border)" />
            </g>
          )
        })}
      </g>
      <path d="M30 280 H414 L428 296 Q430 300 424 300 H20 Q14 300 16 296 Z" fill="var(--text-primary)" />
      <rect x="190" y="282" width="64" height="5" rx="2.5" fill="var(--text-muted)" />
      {/* laptop shadow on desk replaced by flat contact line (no drop shadows) */}
      <path d="M22 300 H422" stroke="var(--text-primary)" strokeOpacity=".15" />

      {/* stack of manila client folders */}
      <g stroke="var(--text-muted)" strokeOpacity=".45" strokeWidth="1.25" strokeLinejoin="round">
        {[0, 1, 2, 3].map((i) => {
          const y = 318 - i * 13
          const x = 404 + (i % 2 ? 6 : 0)
          return (
            <g key={i}>
              <path d={`M${x} ${y} h18 l4 -6 h22 l4 6 h44 v12 h-92 z`} fill="var(--border)" />
              <path d={`M${x} ${y + 3} H${x + 92}`} strokeOpacity=".25" />
            </g>
          )
        })}
      </g>
      <g>
        <path d="M444 280 l4 4 8 -8" stroke="var(--accent)" strokeWidth="2.25" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* pencil */}
      <g transform="rotate(-8 330 410)">
        <rect x="300" y="404" width="120" height="8" rx="2" fill="var(--accent)" />
        <path d="M420 404 l14 4 -14 4 z" fill="var(--border)" stroke="var(--text-muted)" strokeOpacity=".5" />
      </g>
    </svg>
  )
}
