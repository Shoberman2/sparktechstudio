import { useEffect } from 'react'
import { track } from '@vercel/analytics'
import { Shell, Book, Sec, Faq, JsonLd, Band } from './ui.jsx'
import Features from './Features.jsx'
import Path from './Path.jsx'
import { PlanCard } from './Plan.jsx'
import { homeMeta } from '../designs/pages.jsx'
import { membershipOffer, WHOP } from './facts.js'

// Home (2026-11-18, eighth pass). Gold and black throughout, over a still fluid gold ground (public/home/fluid.svg).
// The statement with Book a call (Calendly) first, the services wheel, then the subscription card.
// 2026-11-25: a How It Works path (Path.jsx) between the hero and the wheel, four stops that tick as you scroll (Spencer).
// No product list, no location, no person's name. Every number here is one the founder gave us.

// Home FAQ (founder, 2026-11-21: "add an FAQ at the bottom"). Only facts the site already states. No promised rankings.
// The flat $500 a month per business is stated the same way everywhere (card, FAQ, llms.txt, the assistant, structured data):
// founder, PR #5, merged 2026-11-21.
const faq = [
  ['What does SparkTech Studios do?', 'We design and build websites, keep them running, and help them get found on Google and in AI answers. We also build AI agents, apps and startups.'],
  ['How does a project start?', 'You book a call. We send a written scope with what we’ll build, what it costs and when. Then we build it and launch it.'],
  ['What does it cost?', 'A flat $500 a month per business, no matter what you need: a website, SEO and GEO, an AI agent or an app. It covers the build, maintenance and your updates, with no build fee.'],
  ['How fast can my site be live?', 'Days, not months. The dates go in the written scope.'],
  ['How do I pay?', 'By card through Whop, month to month. You can cancel anytime.' + (WHOP.checkoutReady ? ' Start the membership from the price above, or book a call first.' : '')],
  ['What are SEO and GEO?', 'SEO stands for search engine optimization. It helps people find your site in search results. GEO stands for generative engine optimization. It helps tools like ChatGPT and Perplexity understand and cite your site in their answers.'],
  ['Who owns the site?', 'Ownership, access and support are spelled out in the written scope before any work starts.'],
]
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
// The plan on the card, for search engines and AI answers
const planLd = { '@context': 'https://schema.org', '@type': 'Service', name: 'SparkTech Studios Website Membership', serviceType: 'Websites, SEO and GEO, AI agents and apps', url: 'https://www.sparktechstudio.com/#pricing', provider: { '@id': 'https://www.sparktechstudio.com/#org' }, description: 'A flat $500 a month per business for any SparkTech service: build, maintenance and updates. No build fee.', offers: membershipOffer }

export default function Home() {
  // Arriving from another page at /#services or /#pricing: the wheel only gets its full height once scripts run,
  // so the browser's own jump lands in the wrong place. Jump again once the layout has settled.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    // Service ids on the reel (/#seo, /#apps...) are handled by Features.jsx, which lands the wheel on that service
    if (!id || document.querySelector(`.wheel [id="${CSS.escape(id)}"]`)) return
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' }), 120)
    return () => clearTimeout(t)
  }, [])
  // Funnel (2026-11-22): does the visitor reach the price? Sent once per visit to the page, with the screen type, so a
  // change to the long reel above it (phones scroll past nine services first) can be judged against a baseline.
  useEffect(() => {
    const el = document.getElementById('pricing')
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      track('price_seen', { screen: matchMedia('(max-width: 760px)').matches ? 'phone' : 'wide' })
      io.disconnect()
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <Shell title={homeMeta.title} className="st-home" band={false}>
    <section className="hero hero-home">
      <h1>We Make Your Business The One People Find.</h1>
      <div className="actions"><Book from="hero" /><a className="btn ghost" href="/grader">Score my site</a></div>
    </section>

    <Path />

    <Features />

    <section className="sec plan" id="pricing" aria-labelledby="price-title">
      <div className="wrap plan-in">
        <h2 id="price-title" className="sr">Pricing</h2>
        <div className="reveal"><PlanCard /></div>
      </div>
    </section>

    {/* The closing band sits above the FAQ on the home page (founder, 2026-11-21) */}
    <Band />

    <JsonLd data={faqLd} />
    <JsonLd data={planLd} />
    <Sec title="Questions" id="faq"><Faq items={faq} /></Sec>

  </Shell>
}
