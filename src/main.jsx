import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource/public-sans/latin-400.css'
import '@fontsource/public-sans/latin-600.css'
import '@fontsource/public-sans/latin-800.css'
import '@fontsource/courier-prime/latin-400.css'
import './index.css'
import App from './App.jsx'
import Privacy from './Privacy.jsx'
import { AuthProvider } from './lib/auth'
import { usePath } from './lib/router'
import { Confirm, Signup, Login, Reset, Setup, RequireAuth } from './auth/AuthPages'
import FirmApp from './app/FirmApp'
import Admin from './admin/Admin'

const TITLES = { '/privacy': 'Privacy', '/signup': 'Create account', '/login': 'Sign in', '/reset': 'Reset password', '/confirm': 'Confirm email', '/setup': 'Setup' }

function Routes() {
  const path = usePath()
  const title = TITLES[path] ? `${TITLES[path]} | ChaseList` : path.startsWith('/admin') ? 'Admin | ChaseList' : path.startsWith('/app') ? 'Dashboard | ChaseList' : 'ChaseList: stop chasing client tax documents'
  useEffect(() => { document.title = title }, [title])
  if (path === '/privacy') return <Privacy />
  if (path === '/signup') return <Signup />
  if (path === '/login') return <Login />
  if (path === '/reset') return <Reset />
  if (path === '/confirm') return <Confirm />
  if (path === '/setup') return <Setup />
  if (path === '/app' || path.startsWith('/app/')) return <RequireAuth><FirmApp path={path} /></RequireAuth>
  if (path === '/admin' || path.startsWith('/admin/')) return <RequireAuth><Admin path={path} /></RequireAuth>
  return <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider><Routes /></AuthProvider>
    <Analytics />
  </StrictMode>,
)
