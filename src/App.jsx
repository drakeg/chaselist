import { useEffect, useRef, useState } from 'react'
import CaptureForm from './components/CaptureForm'
import { recordView } from './lib/supabase'
import { VARIANT } from './lib/track'
import { Logo, X } from './components/Icons'

// Headline A/B test. Variant is stored on each lead and page view; see supabase/queries.
const HEADLINES = {
  a: 'Stop chasing client documents.',
  b: 'Get every client document in without writing another reminder.',
}

const PAINS = [
  'You\'ve sent the same "just checking in on those W-2s" email five times this week.',
  'A client said "on it" two weeks ago, and your deadlines kept coming.',
  'Your portal is clunky enough that clients email the files anyway, or text you photos at 11 PM.',
  'Your practice suite is moving to per-client pricing. One solo practitioner\'s renewal went from $1,300 to $13,450.',
]

const STEPS = [
  ['Pick a checklist', 'Start from a 1040, Schedule C, S-corp or monthly books template, adjust it, and send the client their link. It takes under two minutes.'],
  ['Your client uploads from their phone', 'They tap the link, snap photos or attach files, and watch each item check off. There is no portal and no password.'],
  ['ChaseList sends the reminders', 'Reminders go out on your schedule and stop when the last item arrives. Your dashboard shows who has finished, who is stuck and who never opened the link.'],
]

const CHANGES = [
  ['Your hours come back', 'The 5 to 10 hours a week you spend on reminders go back to billable work.'],
  ['Clients finish the list', 'One link and no login. If they can answer a text, they can finish it.'],
  ['Reminders stop on their own', 'Nudges end the moment a list is complete, so your best clients never get pestered.'],
  ['One view of the season', 'Every client is marked complete, stuck or never opened, so you know who to call before the deadline.'],
  ['One price for the firm', '$49 or $149 a month. Adding clients never changes your bill.'],
  ['Your software stays', 'Works next to Drake, Lacerte or ProSeries. Files export to your own Google Drive.'],
]

const TIERS = [
  {
    name: 'Solo', price: '49',
    best: 'For one-preparer firms that chase documents by email.',
    items: ['Up to 150 active client checklists', 'Every US tax template: 1040, Schedule C, S-corp, 1099, bookkeeping', 'Automatic email reminders and a live dashboard', 'Export files to your Google Drive'],
  },
  {
    name: 'Firm', price: '149',
    best: 'For firms with 2 to 9 staff facing a per-client renewal quote.',
    items: ['Unlimited active client checklists', 'Everything in Solo', 'Priority support during filing season', 'Help moving your client list over, free'],
  },
]

const FAQ = [
  ['Is ChaseList available yet?', 'Not yet. This page is collecting a founding list. When early access opens, before the 2027 filing season, you get one email and your first 25 client checklists free. Nothing is charged until you pick a plan.'],
  ['Is it secure enough for tax documents?', 'Files are encrypted in transit and at rest, each client gets a unique link, and documents export to your own Google Drive. We are building to the FTC Safeguards Rule obligations that tax preparers carry.'],
  ['Will my clients actually use it?', 'They don\'t create an account, set a password or install an app. They tap a link, photograph the W-2, and the item checks off.'],
  ['How is this different from TaxDome or Canopy?', 'Those are full suites with CRM, billing, e-signatures and workflows, priced and set up to match. ChaseList only collects documents. You keep your tax software and your files.'],
  ['Why pay for this when email is free?', 'Email costs nothing; your hours don\'t. If follow-ups take five hours a week at your billing rate, $49 a month pays for itself on the first morning of tax season.'],
  ['How long does setup take?', 'An afternoon. The 1040, Schedule C and S-corp templates are built in. Add client names and send the links. There is nothing to migrate and no training to sit through.'],
]

// The hero: one client's checklist, filled in like a paper form.
const LINES = [
  { box: '1', item: 'W-2', entry: 'Jan 28', done: true },
  { box: '2', item: '1099-NEC (2)', entry: 'Jan 28', done: true },
  { box: '3', item: "Driver's license", entry: 'Jan 28', done: true },
  { box: '4', item: '1098 mortgage interest', entry: 'Feb 3', done: true, fresh: true },
  { box: '5', item: 'Prior-year return', entry: 'Reminder Fri 10:00 AM', done: false },
]

function ChecklistForm() {
  return (
    <figure className="slip" aria-label="Example ChaseList checklist for a client named Dana M., four of five documents received">
      <div className="slip__head">
        <span className="slip__formno">Form CL-1</span>
        <span className="slip__title">Client document checklist</span>
        <span className="slip__year">Tax year<br /><b>2026</b></span>
      </div>
      <div className="slip__who">
        <div><span className="lbl">a</span> Client <span className="typed">Dana M.</span></div>
        <div><span className="lbl">b</span> Return <span className="typed">1040 + Sch C</span></div>
      </div>
      <ol className="slip__lines">
        {LINES.map((l) => (
          <li key={l.box} className={l.done ? 'is-in' : 'is-open'}>
            <span className="lbl">{l.box}</span>
            <span className="slip__item">{l.item}</span>
            <span className="typed slip__entry">{l.entry}</span>
            {l.done && <span className={`stamp${l.fresh ? ' stamp--fresh' : ''}`}>Received</span>}
          </li>
        ))}
      </ol>
      <figcaption className="slip__foot">4 of 5 in. One reminder left before Dana is done.</figcaption>
    </figure>
  )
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
          <h3 id="dialog-title">Join the founding list for {tier.name}</h3>
          <p className="small muted">{tier.name} will be ${tier.price} a month. Joining the list costs nothing today.</p>
          <CaptureForm key={tier.name} source="pricing" tier={tier.name} autoFocus />
        </div>
      )}
    </dialog>
  )
}

export default function App() {
  const heroInput = useRef(null)
  const [tier, setTier] = useState(null)
  useEffect(() => { recordView('/') }, [])

  function goToHeroForm(e) {
    e.preventDefault()
    document.getElementById('top')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    setTimeout(() => heroInput.current?.focus({ preventScroll: true }), 350)
  }

  return (
    <>
      <header className="nav">
        <div className="wrap nav__inner">
          <a href="#top" className="wordmark" aria-label="ChaseList home"><Logo size={26} /><span>ChaseList</span></a>
          <nav aria-label="Primary" className="nav__links">
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">Questions</a>
          </nav>
          <a href="#top" className="btn btn--nav" onClick={goToHeroForm}>Get early access</a>
        </div>
      </header>

      <main>
        <section id="top" className="hero">
          <div className="wrap hero__grid">
            <div className="hero__copy">
              <h1 data-variant={VARIANT}>{HEADLINES[VARIANT]}</h1>
              <p className="lead">Send each client one checklist link. ChaseList reminds them until every document is in, so you can get back to the returns.</p>
              <CaptureForm source="hero" inputRef={heroInput} />
              <p className="small muted hero__who">For solo tax preparers and firms with up to 9 staff. Opening before the 2027 filing season.</p>
            </div>
            <ChecklistForm />
          </div>
        </section>

        <section className="band" aria-labelledby="problem-h">
          <div className="wrap row">
            <h2 id="problem-h" className="row__label">Where busy season goes</h2>
            <div className="row__body">
              <ul className="pains">
                {PAINS.map((text) => <li key={text}>{text}</li>)}
              </ul>
              <p className="aside">Many preparers spend 5 to 10 hours a week in busy season typing reminder emails. ChaseList takes that job without asking you to switch suites.</p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="band" aria-labelledby="how-h">
          <div className="wrap row">
            <h2 id="how-h" className="row__label">How it works</h2>
            <div className="row__body">
              <ol className="steps">
                {STEPS.map(([title, body], i) => (
                  <li key={title}>
                    <span className="steps__n" aria-hidden="true">{i + 1}</span>
                    <div><h3>{title}</h3><p>{body}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="wrap demo">
            <figure className="demo__pane">
              <figcaption>What Dana gets on her phone</figcaption>
              <div className="msg">
                <p className="small muted">From ChaseList for Weaver CPA</p>
                <p className="msg__subject">1 item left on your tax checklist</p>
                <p>Hi Dana, your checklist for Weaver CPA has one item left: last year's tax return.</p>
                <p>Tap to snap a photo or upload the file: <span className="msg__link">your checklist link</span></p>
                <p className="small muted">Sent automatically. Reminders stop when your list is done.</p>
              </div>
            </figure>
            <figure className="demo__pane">
              <figcaption>What you see</figcaption>
              <table className="ledger">
                <thead><tr><th scope="col">Client</th><th scope="col">Return</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  <tr><td>Dana M.</td><td>1040 + Sch C</td><td>4 of 5 in</td></tr>
                  <tr><td>R. Patel</td><td>1040</td><td className="ok">Complete</td></tr>
                  <tr><td>Okafor LLC</td><td>S-corp</td><td>6 of 8 in</td></tr>
                  <tr><td>Lin &amp; Co.</td><td>Monthly books</td><td className="warn">Never opened</td></tr>
                </tbody>
              </table>
            </figure>
          </div>
        </section>

        <section className="band" aria-labelledby="changes-h">
          <div className="wrap row">
            <h2 id="changes-h" className="row__label">What changes for your firm</h2>
            <dl className="changes row__body">
              {CHANGES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
            </dl>
          </div>
        </section>

        <section id="pricing" className="band" aria-labelledby="pricing-h">
          <div className="wrap row">
            <div className="row__label">
              <h2 id="pricing-h">Pricing</h2>
              <p className="small muted">A flat monthly price for the whole firm. No per-client fees and no annual contract.</p>
            </div>
            <div className="row__body tiers">
              {TIERS.map((t) => (
                <article key={t.name} className="tier">
                  <h3>{t.name}</h3>
                  <p className="tier__price"><span className="tier__dollar">$</span>{t.price}<span className="tier__per">a month</span></p>
                  <p className="muted">{t.best}</p>
                  <ul className="tier__list">{t.items.map((it) => <li key={it}>{it}</li>)}</ul>
                  <button className={`btn${t.name === 'Solo' ? '' : ' btn--ghost'}`} onClick={() => setTier(t)}>Join the list for {t.name}</button>
                </article>
              ))}
              <p className="small muted tiers__note">Choosing a plan adds you to the founding list for it. Nothing is charged today.</p>
            </div>
          </div>
        </section>

        <section id="faq" className="band" aria-labelledby="faq-h">
          <div className="wrap row">
            <h2 id="faq-h" className="row__label">Questions</h2>
            <dl className="faq row__body">
              {FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
            </dl>
          </div>
        </section>

        <section className="final" aria-labelledby="final-h">
          <div className="wrap final__inner">
            <h2 id="final-h">Get every document in before the deadline without writing another reminder.</h2>
            <p className="lead">Founding members get early access before filing season and 25 client checklists free. No card required.</p>
            <CaptureForm source="final-cta" />
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer__inner small">
          <span className="wordmark wordmark--sm"><Logo size={18} /><span>ChaseList</span></span>
          <span>© 2026 ChaseList. <a href="/privacy">Privacy</a> · <a href="https://github.com/drakeg/chaselist">Source on GitHub</a></span>
        </div>
      </footer>

      <TierDialog tier={tier} onClose={() => setTier(null)} />
    </>
  )
}
