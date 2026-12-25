// Booked calls, measured (2026-11-22, founder: "measure the funnel first"). Every Book a call already sends `book_call`
// (a click). This opens Calendly over the page instead of in a new tab, so a finished booking can be counted too:
// Calendly posts `calendly.event_scheduled` to this window and we send `call_booked` with where the click came from
// and the visitor's utm_source. Vercel Pro keeps two properties per custom event; these are the two.
//
// The link stays a plain link: no JavaScript, a blocked script or a cmd/ctrl/middle click all open Calendly in a new
// tab exactly as before. Calendly's widget (about 4 KB compressed) starts loading as soon as this script runs, so a
// click within the first moment is the only one that still goes to a new tab. A failed load is retried on the next
// visit to a booking link.
import { track } from '@vercel/analytics'
import { getUtm } from './utm.js'

const JS = 'https://assets.calendly.com/assets/external/widget.js'
const CSS = 'https://assets.calendly.com/assets/external/widget.css'
let loading = null
let lastFrom = 'page'

function load() {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const css = document.createElement('link')
    css.rel = 'stylesheet'; css.href = CSS
    document.head.appendChild(css)
    const js = document.createElement('script')
    js.src = JS; js.async = true
    js.onload = () => (window.Calendly ? resolve(window.Calendly) : reject(new Error('no Calendly')))
    js.onerror = reject
    document.head.appendChild(js)
  })
  // A blocked or dropped script means links keep opening in a new tab; forget the failure so the next try loads again
  loading.catch(() => { loading = null })
  return loading
}

const bookLink = e => (e.target instanceof Element ? e.target.closest('a[data-book]') : null)
// Only Calendly links open in the popup; the email fallback in BOOK (when no Calendly link is set) stays a mailto link
const isCalendly = href => /^https:\/\/calendly\.com\//.test(href)

// When the popup closes, the keyboard goes back to the button that opened it, or to Menu if that button was in the menu
// (which closes as the popup opens). Without this it starts again from the top of the page.
function returnFocus(a) {
  let shown = false
  const watch = new MutationObserver(() => {
    if (document.querySelector('.calendly-overlay')) { shown = true; return }
    if (!shown) return
    watch.disconnect()
    // A moment later, once Calendly has let go of the page behind it, and only if nothing else has taken the focus
    setTimeout(() => {
      if (document.activeElement && document.activeElement !== document.body) return
      const to = a.isConnected ? a : document.querySelector('.nav .menu-btn')
      to?.focus({ preventScroll: true })
    }, 0)
  })
  watch.observe(document.body, { childList: true })
}

export function initBooking() {
  if (typeof window === 'undefined') return
  // Bubble phase, so initUtm (capture phase) has already put the visitor's utm_* params on the href
  document.addEventListener('click', e => {
    const a = bookLink(e)
    if (!a || !isCalendly(a.href) || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    lastFrom = a.dataset.from || 'page'
    // Only take over when the widget is ready; otherwise the link opens Calendly in a new tab as it always has
    if (!window.Calendly?.initPopupWidget) { load(); return }
    e.preventDefault()
    returnFocus(a)
    window.Calendly.initPopupWidget({ url: a.href })
  })
  // Fetch the widget now (it is small and async), and again when someone heads for a booking link if that failed
  load()
  const intent = e => { if (bookLink(e)) load() }
  document.addEventListener('pointerover', intent, { passive: true })
  document.addEventListener('touchstart', intent, { passive: true })
  document.addEventListener('focusin', intent)
  // The booking itself
  window.addEventListener('message', e => {
    if (e.origin !== 'https://calendly.com' || e.data?.event !== 'calendly.event_scheduled') return
    track('call_booked', { from: lastFrom, source: getUtm().utm_source || 'direct' })
  })
}
