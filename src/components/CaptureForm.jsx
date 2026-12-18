import { useId, useState } from 'react'
import { saveLead } from '../lib/supabase'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const SUCCESS =
  "You're on the founding list. You'll get one email from us when early access opens — with your 25 free client checklists already attached to your account. Nothing else lands in your inbox before then."

export default function CaptureForm({ source, tier = null, inputRef, autoFocus = false, align = 'left' }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | done | error
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const value = email.trim()
    if (!EMAIL_RE.test(value)) {
      setError('Please enter a valid email address.')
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
      setError('Something went wrong. Please try again.')
    }
  }

  if (status === 'done') {
    return (
      <div className={`capture capture--done capture--${align}`} role="status" aria-live="polite">
        <p className="success">{SUCCESS}</p>
      </div>
    )
  }

  return (
    <form className={`capture capture--${align}`} onSubmit={onSubmit} noValidate>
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
        {/* honeypot — hidden from people, tempting to bots */}
        <div className="hp" aria-hidden="true">
          <label htmlFor={`${id}-company`}>Company website</label>
          <input id={`${id}-company`} name="company_website" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
        </div>
        <button className="btn btn--primary" type="submit" disabled={status === 'sending'}>
          Get early access
        </button>
      </div>
      {error && <p className="capture__error" role="alert">{error}</p>}
      <p className="capture__note small" id={`${id}-note`}>
        One launch email. No spam, no list-selling — we know whose inbox this is.
      </p>
    </form>
  )
}
