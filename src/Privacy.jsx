import { useEffect, useId, useState } from 'react'
import { Logo } from './components/Icons'
import { recordView, saveRemovalRequest } from './lib/client'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const STORED = [
  ['Your account', 'Your email address, a hashed password, your firm name and your name.'],
  ['Your clients and checklists', 'The client names, emails and checklist items you enter. We use client emails only to send the reminders you turn on.'],
  ['The plan you picked', 'If you chose Solo or Firm before signing up. It tells us which price is working.'],
  ['Earlier founding-list signups', 'If you joined the founding list before accounts opened, we still have that email. Ask below and we delete it.'],
  ['Where you came from', 'The utm_source, utm_medium and utm_campaign tags in the link you followed, if it had any. No other referrer data.'],
  ['Which headline you saw', 'We test two headlines. Your browser keeps a one-letter note (a or b) so you see the same one each visit.'],
  ['When you signed up and last signed in', 'Dates and times.'],
]

const NOT_STORED = [
  'Your IP address, location, device or browser details',
  'Tracking cookies or cross-site tracking. Signing in sets one cookie that keeps you signed in. Page counts come from Vercel Web Analytics, which uses no cookies and only reports totals, and from one anonymous row per visit in our own database.',
  'Anything you type that you don\'t save',
]

function RemovalForm() {
  const id = useId()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | done | error
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!EMAIL_RE.test(value)) { setError('Enter the email address you signed up with.'); return }
    setError('')
    setStatus('sending')
    try {
      await saveRemovalRequest(value)
      setStatus('done')
    } catch {
      setStatus('error')
      setError("We couldn't send your request. Check your connection and try again.")
    }
  }

  if (status === 'done') {
    return <p className="success" role="status">Request received. We'll delete that address and any account that uses it within 7 days.</p>
  }

  return (
    <form className="capture" onSubmit={onSubmit} noValidate>
      <div className="capture__row">
        <label htmlFor={`${id}-email`} className="sr-only">Email to remove</label>
        <input id={`${id}-email`} type="email" inputMode="email" autoComplete="email" placeholder="you@yourfirm.com"
          value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} required />
        <button className="btn btn--primary" type="submit" disabled={status === 'sending'}>Remove my email</button>
      </div>
      {error && <p className="capture__error" role="alert">{error}</p>}
    </form>
  )
}

export default function Privacy() {
  useEffect(() => { recordView('/privacy') }, [])
  return (
    <>
      <header className="nav">
        <div className="wrap nav__inner">
          <a href="/" className="wordmark" aria-label="ChaseList home"><Logo size={26} /><span>ChaseList</span></a>
          <a href="/" className="btn btn--nav btn--ghost">Back to ChaseList</a>
        </div>
      </header>

      <main>
        <section className="band band--first" aria-labelledby="privacy-h">
          <div className="wrap row">
            <div className="row__label">
              <h1 id="privacy-h">Privacy</h1>
              <p className="small muted">Last updated January 1, 2027</p>
            </div>
            <div className="row__body prose">
              <p>This page covers ChaseList accounts and the earlier founding list. We'll publish a full policy for client document uploads before that feature opens.</p>

              <h2>What we store</h2>
              <dl className="faq">
                {STORED.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
              </dl>

              <h2>What we don't collect</h2>
              <ul className="plain-list">
                {NOT_STORED.map((t) => <li key={t}>{t}</li>)}
              </ul>

              <h2>Who can see it</h2>
              <p>You and the ChaseList team. Everything is kept in ChaseList's own database, and each firm can see only its own clients. We don't sell, rent or share the list, and we don't add you to anyone else's mailing list.</p>

              <h2 id="remove">Remove your email</h2>
              <p>Enter the address you signed up with and we'll delete it, with everything stored next to it, within 7 days.</p>
              <RemovalForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer__inner small">
          <span className="wordmark wordmark--sm"><Logo size={18} /><span>ChaseList</span></span>
          <span>© 2026 ChaseList. <a href="/privacy">Privacy</a> · <a href="https://github.com/drakeg/chaselist">Source on GitHub</a></span>
        </div>
      </footer>
    </>
  )
}
