import { useEffect, useRef, useState } from 'react'
import CaptureForm from './components/CaptureForm'
import HeroArt from './components/HeroArt'
import { Logo, Mail, Hourglass, Message, TrendUp, Clock, Phone, BellOff, Grid, Tag, Folder, Check, Circle, X } from './components/Icons'

const PAINS = [
  [Mail, 'You\'ve sent the same "just checking in on those W-2s" email five times this week.'],
  [Hourglass, 'The client said "on it" two weeks ago. Your deadline stack didn\'t wait.'],
  [Message, 'Your portal is so clunky clients email you the files anyway — or text you photos at 11 PM.'],
  [TrendUp, 'And now your practice suite wants per-client pricing. One solo practitioner\'s renewal went from $1,300 to $13,450.'],
]

const STEPS = [
  ['Pick a checklist.', 'Choose a template — 1040, Schedule C, S-corp, monthly books — tweak it, and send the client their link. Under two minutes.'],
  ['Clients upload, no login.', 'They tap the link on their phone, snap photos or attach files, and watch items check off. No portal, no password.'],
  ['ChaseList nudges until it\'s done.', 'Automatic reminders go out on your schedule and stop the second the last item lands. Your dashboard shows who\'s done, who\'s stuck, and who never opened the link.'],
]

const BENEFITS = [
  [Clock, 'Get your hours back', 'The 5–10 weekly hours you spend on reminders go back to billable work.'],
  [Phone, 'Clients actually use it', 'One link, no login. If they can answer a text, they can finish the list.'],
  [BellOff, 'Reminders that know when to quit', 'Nudges stop automatically the moment the list is complete. No over-pestering your best clients.'],
  [Grid, 'See the whole season at a glance', 'One dashboard: complete, stuck, or never opened. Know who to call before the deadline does.'],
  [Tag, 'Flat price, no per-client math', '$49 or $149 a month for the whole firm. Your client count never changes your bill.'],
  [Folder, 'Keeps your stack intact', 'Works alongside Drake, Lacerte, or ProSeries. Files export to your own Google Drive.'],
]

const TIERS = [
  {
    name: 'Solo', price: '$49', recommended: true,
    best: 'Best for: one-preparer firms done chasing by email.',
    items: ['Up to 150 active client checklists', 'All US-tax templates (1040, Sch C, S-corp, 1099, bookkeeping)', 'Automatic email reminders + live dashboard', 'Export files to your Google Drive'],
  },
  {
    name: 'Firm', price: '$149',
    best: 'Best for: 2–9-staff firms replacing a per-client renewal quote.',
    items: ['Unlimited active client checklists', 'Everything in Solo, at firm volume', 'Priority support during filing season', 'Free setup help moving your client list over'],
  },
]

const FAQ = [
  ['Is ChaseList available yet?', 'Not yet — this page is for founding early access. Sign up and you\'ll get one email when early access opens, aimed at before the 2027 filing season, plus your first 25 client checklists free. No charge until you choose a plan.'],
  ['Is it secure enough for tax documents?', 'Yes — that\'s non-negotiable. Files are encrypted in transit and at rest, links are unique per client, and documents export to your own Google Drive. We\'re building to the FTC Safeguards Rule obligations tax preparers carry.'],
  ['Will my clients actually use it?', 'That\'s the whole design. No account, no password, no app. They tap a link, snap a photo of a W-2, and the item checks off. If they can answer a text, they can finish the list.'],
  ['How is this different from TaxDome or Canopy?', 'Those are full suites — CRM, billing, signatures, workflows — with pricing and setup to match. ChaseList does one job: get documents in without you chasing. You keep your tax engine and your files.'],
  ['Why pay for this when email is free?', 'Email is free; your hours aren\'t. If follow-ups eat even five hours a week at your billing rate, $49 a month pays for itself in the first morning of tax season.'],
  ['How long does setup take?', 'An afternoon. Templates for 1040, Schedule C, and S-corp returns are built in — add your client names, send links, done. No migration project, no training videos.'],
]

const DASH = [
  [true, 'W-2', 'uploaded Jan 28, 9:14 PM'],
  [true, '1099-NEC (×2)', 'uploaded Jan 28'],
  [true, "Driver's license", 'uploaded Jan 28'],
  [false, '1098 mortgage interest', 'nudge scheduled Fri 10:00 AM'],
  [false, 'Prior-year return', 'nudge scheduled Fri 10:00 AM'],
]

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -8% 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function TierDialog({ tier, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (tier && d && !d.open) d.showModal()
    if (!tier && d?.open) d.close()
  }, [tier])
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }} aria-labelledby="dialog-title">
      {tier && (
        <div className="dialog__body">
          <button className="dialog__close" onClick={onClose} aria-label="Close"><X /></button>
          <p className="eyebrow">{tier.name} — {tier.price}/mo</p>
          <h3 id="dialog-title">Join the founding list for {tier.name}</h3>
          <p className="small muted">Clicking a tier joins the founding list for that plan — you won't be charged anything today.</p>
          <CaptureForm key={tier.name} source="pricing" tier={tier.name} autoFocus />
        </div>
      )}
    </dialog>
  )
}

export default function App() {
  useReveal()
  const heroInput = useRef(null)
  const [tier, setTier] = useState(null)

  function goToHeroForm(e) {
    e.preventDefault()
    document.getElementById('top')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    setTimeout(() => heroInput.current?.focus({ preventScroll: true }), 350)
  }

  return (
    <>
      <header className="nav">
        <div className="container nav__inner">
          <a href="#top" className="wordmark" aria-label="ChaseList home"><Logo size={28} /><span>ChaseList</span></a>
          <nav aria-label="Primary" className="nav__links">
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a href="#top" className="btn btn--primary btn--nav" onClick={goToHeroForm}>Get early access</a>
        </div>
      </header>

      <main>
        {/* 1. HERO */}
        <section id="top" className="section section--bg hero">
          <div className="container hero__grid">
            <div className="hero__copy">
              <h1 className="reveal" style={{ '--i': 0 }}>Stop chasing client documents.<br className="br-desk" /> Start finishing returns.</h1>
              <p className="lead reveal" style={{ '--i': 1 }}>One checklist link per client, automatic nudges until every item lands — built for solo tax pros and small firms.</p>
              <div className="reveal" style={{ '--i': 2 }}>
                <CaptureForm source="hero" inputRef={heroInput} />
              </div>
              <p className="cred small reveal" style={{ '--i': 3 }}>Tax pros report spending 5–10 hours a week on hand-typed reminder emails during busy season.</p>
            </div>
            <div className="hero__art reveal" style={{ '--i': 2 }}>
              <HeroArt />
            </div>
          </div>
        </section>

        {/* 2. PROBLEM */}
        <section className="section section--surface" aria-labelledby="problem-h">
          <div className="container narrow">
            <h2 id="problem-h" className="reveal">The follow-up loop is eating your season</h2>
            <ul className="pains">
              {PAINS.map(([Icon, text], i) => (
                <li key={i} className="reveal" style={{ '--i': i }}><Icon className="icon" /><span>{text}</span></li>
              ))}
            </ul>
            <p className="closing reveal">You didn't become a tax pro to write reminder emails. There's a simpler fix than another suite.</p>
          </div>
        </section>

        {/* 3. HOW IT WORKS + DEMO */}
        <section id="how-it-works" className="section section--bg" aria-labelledby="how-h">
          <div className="container">
            <h2 id="how-h" className="reveal">Three steps. Zero follow-up emails.</h2>
            <ol className="steps">
              {STEPS.map(([title, body], i) => (
                <li key={i} className="step reveal" style={{ '--i': i }}>
                  <span className="step__num" aria-hidden="true">{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>

            <p className="demo__intro reveal">Here's what one client looks like in ChaseList.</p>
            <div className="demo">
              <figure className="card demo__card reveal" style={{ '--i': 0 }}>
                <figcaption className="demo__label">What your client gets</figcaption>
                <div className="phone">
                  <div className="phone__bar" aria-hidden="true"><span /></div>
                  <div className="msg">
                    <p className="msg__from small">ChaseList for Weaver CPA</p>
                    <p className="msg__subject">2 items left on your tax checklist</p>
                    <p>Hi Dana — your checklist for Weaver CPA has 2 items left:</p>
                    <ul className="msg__list">
                      <li>1098 mortgage interest statement</li>
                      <li>Last year's tax return</li>
                    </ul>
                    <p>Tap to snap a photo or upload a file: <span className="msg__link">[checklist link]</span></p>
                    <p>Takes about two minutes.</p>
                    <p className="msg__sig small">— Sent automatically. Reminders stop when your list is done.</p>
                  </div>
                </div>
                <p className="demo__foot small">Nudge #2 of a schedule you set. No account, no password, no app for Dana to install.</p>
              </figure>

              <figure className="card demo__card reveal" style={{ '--i': 1 }}>
                <figcaption className="demo__label">What you see</figcaption>
                <div className="dash">
                  <div className="dash__head">
                    <span className="dash__name">Dana M. — 1040 + Schedule C</span>
                    <span className="dash__count">3 of 5 in</span>
                  </div>
                  <ul className="dash__list">
                    {DASH.map(([done, item, note]) => (
                      <li key={item} className={done ? 'is-done' : 'is-open'}>
                        {done ? <Check className="dash__icon dash__icon--done" /> : <Circle className="dash__icon dash__icon--open" />}
                        <span className="dash__item">{item}</span>
                        <span className="dash__note">— {note}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="dash__meta small">Last opened: yesterday · Reminders: active</p>
                </div>
              </figure>
            </div>
            <p className="demo__caption reveal">When Dana uploads the last two items, her reminders stop and her card turns green. You never typed a word.</p>

            <div className="demo__capture reveal">
              <CaptureForm source="how-it-works" align="center" />
            </div>
          </div>
        </section>

        {/* 4. BENEFITS */}
        <section className="section section--surface" aria-label="Benefits">
          <div className="container">
            <div className="benefits">
              {BENEFITS.map(([Icon, title, body], i) => (
                <article key={title} className="card benefit reveal" style={{ '--i': i % 3 }}>
                  <Icon className="icon" />
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PRICING */}
        <section id="pricing" className="section section--bg" aria-labelledby="pricing-h">
          <div className="container">
            <h2 id="pricing-h" className="center reveal">Flat pricing. No per-client fees. No annual contract.</h2>
            <div className="tiers">
              {TIERS.map((t, i) => (
                <article key={t.name} className={`card tier reveal${t.recommended ? ' tier--rec' : ''}`} style={{ '--i': i }}>
                  {t.recommended && <span className="badge">Recommended</span>}
                  <h3>{t.name}</h3>
                  <p className="tier__price"><span>{t.price}</span>/mo</p>
                  <p className="tier__best muted">{t.best}</p>
                  <ul className="tier__list">
                    {t.items.map((it) => <li key={it}><Check className="icon icon--sm" /><span>{it}</span></li>)}
                  </ul>
                  <button className={`btn ${t.recommended ? 'btn--primary' : 'btn--secondary'} btn--block`} onClick={() => setTier(t)}>
                    Get early access — {t.name}
                  </button>
                </article>
              ))}
            </div>
            <p className="tiers__note small muted center reveal">Clicking a tier joins the founding list for that plan — you won't be charged anything today.</p>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="section section--surface" aria-labelledby="faq-h">
          <div className="container narrow">
            <h2 id="faq-h" className="reveal">Questions, answered</h2>
            <dl className="faq">
              {FAQ.map(([q, a]) => (
                <div key={q} className="faq__item reveal">
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 7. FINAL CTA */}
        <section className="section section--bg final" aria-labelledby="final-h">
          <div className="container narrow center">
            <h2 id="final-h" className="reveal">Get every document in before the deadline — without writing one more reminder email.</h2>
            <p className="lead reveal">Founding users get early access before filing season and their first 25 client checklists free. No card, no commitment.</p>
            <div className="reveal"><CaptureForm source="final-cta" align="center" /></div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer__inner small muted">
          <span className="wordmark wordmark--sm"><Logo size={20} /><span>ChaseList</span></span>
          <span>© 2026 ChaseList</span>
        </div>
      </footer>

      <TierDialog tier={tier} onClose={() => setTier(null)} />
    </>
  )
}
