import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource/public-sans/latin-400.css'
import '@fontsource/public-sans/latin-600.css'
import '@fontsource/public-sans/latin-800.css'
import '@fontsource/courier-prime/latin-400.css'
import './index.css'
import App from './App.jsx'
import Privacy from './Privacy.jsx'

const isPrivacy = /^\/privacy\/?$/.test(window.location.pathname)
if (isPrivacy) document.title = 'Privacy | ChaseList'
const Page = isPrivacy ? Privacy : App

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
    <Analytics />
  </StrictMode>,
)
