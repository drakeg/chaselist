import { useEffect, useId, useState } from 'react'
import { Logo } from '../components/Icons'
import { api, auth, signupMeta } from '../lib/client'
import { useAuth } from '../lib/auth'
import { Link, navigate, param } from '../lib/router'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MIN_PW = 8
// One-time tokens arrive after the "#", as in /reset#token=abc.
const hashToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token')

// Only allow in-site redirects after sign-in.
function nextPath() {
  const n = param('next')
  return n && /^\/(?![/\\])/.test(n) ? n : '/app'
}

export function AuthLayout({ title, intro, children, foot }) {
  const { serverError } = useAuth()
  return (
    <div className="auth">
      <header className="auth__head">
        <Link to="/" className="wordmark" aria-label="ChaseList home"><Logo size={26} /><span>ChaseList</span></Link>
      </header>
      <main className="auth__main">
        <div className="auth__card">
          <h1>{title}</h1>
          {serverError
            ? <FormError>{serverError.code === 'no_database' ? serverError.message : 'The server isn\'t responding. Try again in a minute.'}</FormError>
            : <>{intro && <p className="muted">{intro}</p>}{children}</>}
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

// The server's messages for these codes are written for people. Anything else gets a plain one.
const READABLE = new Set(['bad_email', 'weak_password', 'email_taken', 'setup_done', 'bad_login', 'disabled', 'unconfirmed',
  'rate_limited', 'bad_token', 'no_mail', 'no_database', 'wrong_password', 'signed_out'])
export function friendly(err) {
  return READABLE.has(err?.code) ? err.message : 'Something went wrong. Check your connection and try again.'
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
    const { data, error: err } = await auth.signUp({
      email: f.email.trim().toLowerCase(), password: f.password, setup: setupAdmin,
      meta: signupMeta({ firm_name: f.firm.trim(), owner_name: f.name.trim(), plan }),
    })
    if (err) { setStatus('idle'); setError(friendly(err)); return }
    // Without email set up on the server, the account is ready straight away.
    if (data.user) { navigate(setupAdmin ? '/admin' : '/app', { replace: true }); return }
    setStatus('done')
  }

  if (status === 'done') {
    return (
      <div className="success" role="status">
        <p><b>Check your email.</b> We sent a confirmation link to {f.email.trim()}. Open it to finish setting up {f.firm.trim()}.</p>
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
    api.rpc('admin_exists').then(({ data, error }) => setState(error ? 'error' : data ? 'taken' : 'open'))
  }, [])
  return (
    <AuthLayout title="Set up ChaseList" intro="Create the first admin account. This page closes once an admin exists.">
      {state === 'checking' && <p className="muted">Checking…</p>}
      {state === 'error' && <FormError>Setup can't reach the database. Check DATABASE_URL and the server log.</FormError>}
      {state === 'taken' && <p>Setup is already done. <Link to="/login">Sign in</Link>.</p>}
      {state === 'open' && <SignupForm setupAdmin />}
    </AuthLayout>
  )
}

export function Login() {
  const { user } = useAuth()
  const [f, setF] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')
  const [resent, setResent] = useState(false)
  const [unconfirmed, setUnconfirmed] = useState(false)

  useEffect(() => { if (user) navigate(nextPath(), { replace: true }) }, [user])

  // Fresh install: show admin setup before normal sign-in.
  useEffect(() => {
    api.rpc('admin_exists').then(({ data }) => { if (data === false) navigate('/setup', { replace: true }) })
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    if (!EMAIL_RE.test(f.email.trim()) || !f.password) { setError('Enter your email and password.'); return }
    setStatus('sending')
    setError('')
    const { error: err } = await auth.signIn(f.email.trim().toLowerCase(), f.password)
    setStatus('idle')
    setUnconfirmed(err?.code === 'unconfirmed')
    if (err) setError(friendly(err))
  }

  async function resend() {
    const { error: err } = await auth.resend(f.email.trim().toLowerCase())
    if (err) setError(friendly(err))
    else setResent(true)
  }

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
  const { mail } = useAuth()
  // The emailed link carries a one-time token.
  const [token, setToken] = useState(hashToken)
  useEffect(() => { if (token) window.history.replaceState(null, '', '/reset') }, [token])
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')

  async function request(e) {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) { setError('Enter the email you signed up with.'); return }
    setStatus('sending')
    setError('')
    const { error: err } = await auth.forgot(email.trim().toLowerCase())
    if (err) { setStatus('idle'); setError(friendly(err)); return }
    setStatus('done')
  }

  async function choose(e) {
    e.preventDefault()
    if (pw.length < MIN_PW) { setError(`Use at least ${MIN_PW} characters.`); return }
    setStatus('sending')
    const { error: err } = await auth.reset(token, pw)
    if (err) {
      setStatus('idle')
      setError(friendly(err))
      if (err.code === 'bad_token') setToken(null)
      return
    }
    navigate('/app', { replace: true })
  }

  if (token) {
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
      {!mail
        ? <><FormError>{error}</FormError><p>This site can't send email yet, so a password can't be reset here. Contact support.</p></>
        : status === 'done' ? <p className="success" role="status">If an account uses {email.trim()}, a reset link is on its way.</p>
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

// Lands here from a confirmation email. A button press, not the page load, uses the
// token, because mail scanners open links too.
export function Confirm() {
  const [token] = useState(() => hashToken())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { window.history.replaceState(null, '', '/confirm') }, [])
  async function go() {
    setBusy(true)
    const { error: err } = await auth.confirm(token)
    if (err) { setBusy(false); setError(friendly(err)); return }
    navigate('/app', { replace: true })
  }
  return (
    <AuthLayout title="Confirm your email" foot={<Link to="/login">Back to sign in</Link>}>
      <FormError>{error || (token ? '' : 'This link is incomplete. Open it again from the email.')}</FormError>
      {token && !error && <button className="btn btn--block" onClick={go} disabled={busy}>Confirm and sign in</button>}
    </AuthLayout>
  )
}

// Route guard: send signed-out visitors to /login and back afterwards.
export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  useEffect(() => {
    if (!loading && !user) navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`, { replace: true })
  }, [loading, user])
  if (loading || !user) return <p className="loading muted">Loading…</p>
  return children
}
