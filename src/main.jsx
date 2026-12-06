import { lazy, StrictMode, Suspense } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import './index.css'
import App from './App.jsx'
import { initUtm } from './lib/utm.js'
import { initBooking } from './lib/booking.js'

// The July 2026 concept lab stays reachable at /mockups. Everything else is the site.
// The labs were drawn in Instrument Sans, which the site no longer loads, so they bring their own copy
const labFont = () => Promise.all(['400', '500', '600', '700'].map(w => import(`@fontsource/instrument-sans/${w}.css`)))
const MockupLab = lazy(() => labFont().then(() => import('./mockups/MockupLab.jsx')))
const isLabPath = window.location.pathname.startsWith('/mockups')
// Three new directions under review at /designs
const DesignLab = lazy(() => labFont().then(() => import('./designs/DesignLab.jsx')))
const isDesignPath = window.location.pathname.startsWith('/designs')

// Personal checker links carry a business's website address (/grader?url=...). Analytics never receives it: only the
// `url` parameter is removed; the path and utm_* stay, so link visits are still counted by outreach lane. See /privacy.
const withoutAddress = event => {
  try {
    const u = new URL(event.url)
    if (!u.searchParams.has('url')) return event
    u.searchParams.delete('url')
    return { ...event, url: u.toString() }
  } catch { return event }
}

initUtm()
initBooking()
const root = document.getElementById('root')
const tree = (
  <StrictMode>
    {isDesignPath ? (
      <Suspense fallback={null}>
        <DesignLab />
      </Suspense>
    ) : isLabPath ? (
      <Suspense fallback={null}>
        <MockupLab />
      </Suspense>
    ) : (
      <App />
    )}
    <Analytics beforeSend={withoutAddress} />
  </StrictMode>
)
// Site pages arrive prerendered (scripts/prerender.mjs), so hydrate them; the labs still render from an empty root
if (root.hasChildNodes() && !isLabPath && !isDesignPath) hydrateRoot(root, tree)
else createRoot(root).render(tree)
