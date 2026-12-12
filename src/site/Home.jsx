import { useEffect } from 'react'
import { track } from '@vercel/analytics'
import { Shell, Book, Join, Sec, Faq, JsonLd, Band } from './ui.jsx'
import ServiceSelector from './ServiceSelector.jsx'
import Path from './Path.jsx'
import { homeMeta } from '../designs/pages.jsx'
import { membershipOffer, pricing, WHOP, siteOwnership } from './facts.js'

const faq = [
  ['What does SparkTech Studios do?', 'We design and build websites, keep them running, and help them get found on Google and in AI answers. We also build AI agents, apps and startup MVPs.'],
  ['How does a custom project start?', 'Book a call and tell us what you need. We put the deliverables, price, and dates in writing before work starts.'],
  ['How does the membership work?', pricing.site.scope],
  ['How fast can my site be live?', 'Days, not months. The dates go in the written scope.'],
  ['How do I pay?', 'By card through Whop.'],
  ['What are SEO and GEO?', 'Search engine optimization (SEO) helps people find your site in search results. Generative engine optimization (GEO) helps tools like ChatGPT and Perplexity understand and cite your site.'],
  siteOwnership,
]

const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
const planLd = { '@context': 'https://schema.org', '@type': 'Service', name: 'SparkTech Studios Website Membership', serviceType: 'Website design, hosting and maintenance', url: 'https://www.sparktechstudio.com/#pricing', provider: { '@id': 'https://www.sparktechstudio.com/#org' }, description: pricing.site.scope, offers: membershipOffer }

function Offer({ name, price, unit, features, children }) {
  return (
    <article className="offer">
      <h3>{name}</h3>
      <p className="offer-price">{price}{unit && <span>{unit}</span>}</p>
      <ul>
        {features.map(feature => <li key={feature}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10.5 8 14.5 16.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {feature}
        </li>)}
      </ul>
      {children}
    </article>
  )
}

export default function Home() {
  // Preserve the price-view event and screen buckets as the layout changes.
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

  return (
    <Shell title={homeMeta.title} className="st-home" band={false}>
      <section className="day-hero">
        <picture aria-hidden="true">
          <source media="(max-width: 650px)" srcSet="/brand/spark-cloud-mobile.webp" />
          <img src="/brand/spark-cloud.webp" alt="" width="2400" height="1400" fetchPriority="high" />
        </picture>
        <div className="wrap">
          <h1>We Build Websites,<br /> Apps &amp; AI Agents.</h1>
          <p>We keep your site up to date and help customers find you on Google and in AI search.</p>
          <div className="actions"><Book from="hero" /><a className="btn ghost" href="#services">Explore services</a></div>
        </div>
      </section>

      <Path />
      <ServiceSelector />

      <section className="sec day-checker" id="checker" aria-labelledby="checker-title">
        <div className="wrap">
          <div>
            <h2 id="checker-title">How Easy Are You To Find?</h2>
            <p>Get a free SEO and GEO score with a list of fixes. No email needed.</p>
            <a className="btn" href="/grader">Check my website</a>
          </div>
          <dl>
            <div><dt>SEO</dt><dd>Help people find your site in search.</dd></div>
            <div><dt>GEO</dt><dd>Help AI tools read and cite your site.</dd></div>
          </dl>
        </div>
      </section>

      <section className="sec day-price" id="pricing" aria-labelledby="price-title">
        <div className="wrap">
          <h2 id="price-title">Find The Right Fit</h2>
          <div className="day-price-layout">
            <Offer name={pricing.site.name} price={pricing.site.price} unit="/ month" features={[
              'Website design and development',
              'Hosting and maintenance',
              'Content and feature updates',
              'Page titles and sitemap',
              'No upfront build fee',
            ]}>
              {WHOP.checkoutReady ? <Join from="price-card" /> : <Book from="membership" />}
            </Offer>
            <Offer name="Custom Project" price="By quote" features={[
              'Project planning call',
              'Written scope, price and timeline',
              'Custom website, app or AI agent',
              'Testing before launch',
              'Launch support',
            ]}>
              <Book from="custom-project" />
            </Offer>
          </div>
        </div>
      </section>

      <JsonLd data={faqLd} />
      <JsonLd data={planLd} />
      <Sec title="Questions" id="faq"><Faq items={faq} /></Sec>
      <Band title="What Are You Building?" />
    </Shell>
  )
}
