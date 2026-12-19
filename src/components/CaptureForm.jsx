import { useId, useState } from 'react'
import { saveLead } from '../lib/supabase'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const SUCCESS =
  "You're on the founding list. We'll send one email when early access opens, and your 25 free client checklists will already be on your account. Nothing else comes before then."

export default function CaptureForm({ source, tier = null, inputRef, autoFocus = false }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | done | error
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const value = email.trim()
    if (!EMAIL_RE.test(value)) {
      setError('Enter an email address like you@yourfirm.com.')
      return
    }
    setError('')
    // Honeypot filled: silently pretend success, store nothing.
    if (hp) { setStatus('done'); return }
    setStatus('sending')
    try {
      await saveLead({ email: value.toLowerCase(), source, tier })
      setStatus('done')
    } catch {
      setStatus('error')
      setError("We couldn't save your email. Check your connection and try again.")
    }
  }

  if (status === 'done') {
    return (
      <div className="capture capture--done" role="status" aria-live="polite">
        <p className="success">{SUCCESS}</p>
      </div>
    )
  }

  return (
    <form className="capture" onSubmit={onSubmit} noValidate>
      <div className="capture__row">
        <label htmlFor={`${id}-email`} className="sr-only">Work email</label>
        <input
          ref={inputRef}
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@yourfirm.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={`${id}-note`}
          autoFocus={autoFocus}
          required
        />
        {/* honeypot: hidden from people, tempting to bots */}
        <div className="hp" aria-hidden="true">
          <label htmlFor={`${id}-company`}>Company website</label>
          <input id={`${id}-company`} name="company_website" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
        </div>
        <button className="btn" type="submit" disabled={status === 'sending'}>
          Get early access
        </button>
      </div>
      {error && <p className="capture__error" role="alert">{error}</p>}
      <p className="capture__note small" id={`${id}-note`}>
        One email when early access opens. We never sell or share your address. <a href="/privacy">Privacy</a>
      </p>
    </form>
  )
}
