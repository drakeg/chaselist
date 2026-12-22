import { useEffect, useId, useState } from 'react'
import { Logo } from '../components/Icons'
import { sb, signupMeta } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Link, navigate, param } from '../lib/router'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MIN_PW = 8
const origin = () => window.location.origin

// Only allow in-site redirects after sign-in.
function nextPath() {
  const n = param('next')
  return n && n.startsWith('/') && !n.startsWith('//') ? n : '/app'
}

export function AuthLayout({ title, intro, children, foot }) {
  return (
    <div className="auth">
      <header className="auth__head">
        <Link to="/" className="wordmark" aria-label="ChaseList home"><Logo size={26} /><span>ChaseList</span></Link>
      </header>
      <main className="auth__main">
        <div className="auth__card">
          <h1>{title}</h1>
          {intro && <p className="muted">{intro}</p>}
          {children}
        </div>
        {foot && <p className="auth__foot small">{foot}</p>}
      </main>
    </div>
  )
}

export function Field({ label, hint, error, ...input }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <p className="field__hint small" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error small" role="alert">{error}</p>}
    </div>
  )
}

export function FormError({ children }) {
  return children ? <p className="form-error" role="alert">{children}</p> : null
}

// Supabase error messages are fine for developers; preparers get plain ones.
function friendly(err) {
  const m = (err?.message || '').toLowerCase()
  if (m.includes('invalid login')) return 'That email and password don\'t match an account.'
  if (m.includes('email not confirmed')) return 'Confirm your email first. Check your inbox for the link we sent.'
  if (m.includes('already registered')) return 'An account already uses that email. Sign in or reset your password.'
  if (m.includes('banned')) return 'This account is disabled. Email support if you think that\'s a mistake.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Wait a minute and try again.'
  if (m.includes('password')) return err.message
  return 'Something went wrong. Check your connection and try again.'
}

function SignupForm({ setupAdmin = false }) {
  const plan = ['Solo', 'Firm'].includes(param('plan')) ? param('plan') : null
  const [f, setF] = useState({ firm: '', name: '', email: '', password: '' })
  const [errs, setErrs] = useState({})
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function onSubmit(e) {
    e.preventDefault()
    const v = {}
    if (!f.firm.trim()) v.firm = 'Enter your firm name.'
    if (!EMAIL_RE.test(f.email.trim())) v.email = 'Enter an email address like you@yourfirm.com.'
    if (f.password.length < MIN_PW) v.password = `Use at least ${MIN_PW} characters.`
    setErrs(v)
    if (Object.keys(v).length) return
    setError('')
    setStatus('sending')
    const { error: err } = await sb.auth.signUp({
      email: f.email.trim().toLowerCase(),
      password: f.password,
      options: {
        emailRedirectTo: `${origin()}/app`,
        data: signupMeta({ firm_name: f.firm.trim(), owner_name: f.name.trim(), plan, ...(setupAdmin ? { setup_admin: 'true' } : {}) }),
      },
    })
    if (err) { setStatus('idle'); setError(friendly(err)); return }
    setStatus('done')
  }

  if (status === 'done') {
    return (
      <div className="success" role="status">
        <p><b>Check your email.</b> We sent a confirmation link to {f.email.trim()}. Open it on this device to finish setting up {f.firm.trim()}.</p>
      </div>
    )
  }
  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {plan && <p className="pill">Plan: {plan}. Nothing is charged until you choose to pay.</p>}
      <Field label="Firm name" autoComplete="organization" value={f.firm} onChange={set('firm')} error={errs.firm} />
      <Field label="Your name" autoComplete="name" value={f.name} onChange={set('name')} />
      <Field label="Work email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set('email')} error={errs.email} />
      <Field label="Password" type="password" autoComplete="new-password" hint={`At least ${MIN_PW} characters.`} value={f.password} onChange={set('password')} error={errs.password} />
      <FormError>{error}</FormError>
      <button className="btn btn--block" type="submit" disabled={status === 'sending'}>{setupAdmin ? 'Create admin account' : 'Create account'}</button>
    </form>
  )
}

export function Signup() {
  return (
    <AuthLayout
      title="Create your ChaseList account"
      intro="Your first 25 client checklists are free. No card required."
      foot={<>Already have an account? <Link to="/login">Sign in</Link>. <Link to="/privacy">Privacy</Link></>}
    >
      <SignupForm />
    </AuthLayout>
  )
}

// First-run setup: only shown while no admin exists (checked by admin_exists()).
export function Setup() {
  const [state, setState] = useState('checking')
  useEffect(() => {
    sb.rpc('admin_exists').then(({ data, error }) => setState(error ? 'error' : data ? 'taken' : 'open'))
  }, [])
  return (
    <AuthLayout title="Set up ChaseList" intro="Create the first admin account. This page closes once an admin exists.">
      {state === 'checking' && <p className="muted">Checking…</p>}
      {state === 'error' && <FormError>Setup can't reach the database. Has the migration been applied?</FormError>}
      {state === 'taken' && <p>Setup is already done. <Link to="/login">Sign in</Link>.</p>}
      {state === 'open' && <SignupForm setupAdmin />}
    </AuthLayout>
  )
}

export function Login() {
  const { session } = useAuth()
  const [f, setF] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')
  const [resent, setResent] = useState(false)

  useEffect(() => { if (session) navigate(nextPath(), { replace: true }) }, [session])

  async function onSubmit(e) {
    e.preventDefault()
    if (!EMAIL_RE.test(f.email.trim()) || !f.password) { setError('Enter your email and password.'); return }
    setStatus('sending')
    setError('')
    const { error: err } = await sb.auth.signInWithPassword({ email: f.email.trim().toLowerCase(), password: f.password })
    setStatus('idle')
    if (err) setError(friendly(err))
  }

  async function resend() {
    await sb.auth.resend({ type: 'signup', email: f.email.trim().toLowerCase(), options: { emailRedirectTo: `${origin()}/app` } })
    setResent(true)
  }

  const unconfirmed = error.startsWith('Confirm your email')
  return (
    <AuthLayout title="Sign in" foot={<>New to ChaseList? <Link to="/signup">Create an account</Link></>}>
      <form className="form" onSubmit={onSubmit} noValidate>
        <Field label="Email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Field label="Password" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <FormError>{error}</FormError>
        {unconfirmed && !resent && <button type="button" className="linkbtn" onClick={resend}>Send the confirmation email again</button>}
        {resent && <p className="small muted" role="status">Sent. Check your inbox.</p>}
        <button className="btn btn--block" type="submit" disabled={status === 'sending'}>Sign in</button>
        <p className="small"><Link to="/reset">Forgot your password?</Link></p>
      </form>
    </AuthLayout>
  )
}

export function Reset() {
  const { recovery, setRecovery, session } = useAuth()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')
  // The emailed link lands here with a recovery session.
  const choosing = recovery || (session && window.location.hash.includes('type=recovery'))

  async function request(e) {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) { setError('Enter the email you signed up with.'); return }
    setStatus('sending')
    setError('')
    const { error: err } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${origin()}/reset` })
    if (err) { setStatus('idle'); setError(friendly(err)); return }
    setStatus('done')
  }

  async function choose(e) {
    e.preventDefault()
    if (pw.length < MIN_PW) { setError(`Use at least ${MIN_PW} characters.`); return }
    setStatus('sending')
    const { error: err } = await sb.auth.updateUser({ password: pw })
    if (err) { setStatus('idle'); setError(friendly(err)); return }
    setRecovery(false)
    navigate('/app', { replace: true })
  }

  if (choosing) {
    return (
      <AuthLayout title="Choose a new password">
        <form className="form" onSubmit={choose} noValidate>
          <Field label="New password" type="password" autoComplete="new-password" hint={`At least ${MIN_PW} characters.`} value={pw} onChange={(e) => setPw(e.target.value)} />
          <FormError>{error}</FormError>
          <button className="btn btn--block" type="submit" disabled={status === 'sending'}>Save password</button>
        </form>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Reset your password" intro="We'll email you a link to choose a new one." foot={<Link to="/login">Back to sign in</Link>}>
      {status === 'done'
        ? <p className="success" role="status">If an account uses {email.trim()}, a reset link is on its way.</p>
        : (
          <form className="form" onSubmit={request} noValidate>
            <Field label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <FormError>{error}</FormError>
            <button className="btn btn--block" type="submit" disabled={status === 'sending'}>Send reset link</button>
          </form>
        )}
    </AuthLayout>
  )
}

// Route guard: send signed-out visitors to /login and back afterwards.
export function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  useEffect(() => {
    if (session === null) navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`, { replace: true })
  }, [session])
  if (loading || !session) return <p className="loading muted">Loading…</p>
  return children
}
