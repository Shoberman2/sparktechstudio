import { useEffect } from 'react'
import { track } from '@vercel/analytics'
import { Shell, Street, Book, Join, Sec, Tiles, Faq, JsonLd } from './ui.jsx'
import { Scene, SearchCard, CakeCard, RequestCard, Chat } from './Mocks.jsx'
import Path from './Path.jsx'
import { homeMeta } from '../designs/pages.jsx'
import { membershipOffer, pricing, WHOP, siteOwnership } from './facts.js'

// Home, One Lit Window (Spencer's pick of three, 2026-12-25). A dark street with one shop lit is the whole idea: be the one
// people find. The photo is the site's signature (ui.jsx, Street); everything between the hero and the closing band is white.
// Order: hero, one evening at an example shop, the bigger work, how a website gets built, the plans, the checker, questions.
// The price is never stated here (facts.js, `pricing`).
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

// Addresses that older links use (/#seo, /#agents, /#apps and so on). Each lands on the part of the page about it.
const Anchors = ({ ids }) => ids.map(id => <span className="anchor" key={id} id={id} />)

const Tick = () => <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5 8 14.5 16.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>

// One evening at an example shop. Each picture is one image to a screen reader (`alt`); the caption tells the story.
const evening = [
  {
    time: '9:42 PM', at: '21:42', title: 'Someone Finds You',
    line: <>We set up your site for <a href="/services/seo-aeo">Google and AI answers</a>.</>,
    alt: 'A person by a window at night searches for a birthday cake and finds Maple & Rye Bakery.',
    pic: <Scene img="search" w={1800} h={1196} at="62% 50%"><SearchCard /></Scene>,
  },
  {
    time: '9:47 PM', at: '21:47', title: 'Your Site Does The Talking',
    line: 'Photos, details and a way to ask, at any hour.',
    alt: 'A finger on a glowing screen in the dark, asking the bakery for a chocolate cake on Saturday.',
    pic: <Scene img="ask" w={1600} h={1071} at="52% 78%"><CakeCard /></Scene>,
  },
  {
    time: '7:00 AM', at: '07:00', title: 'You Walk In To Work',
    line: 'It’s in your inbox before the lights are on.',
    alt: 'An Open sign on a shop door in the morning, with a new request waiting for the owner.',
    pic: <Scene img="morning" w={1800} h={1200} at="72% 40%"><RequestCard /></Scene>,
  },
]

const bigger = [
  { id: 'apps', name: 'Apps', line: 'Orders, customers and schedules in one place.', href: '/services/web-app-development', pic: <img src="/home/window/orders.webp" alt="" width="2000" height="1288" loading="lazy" decoding="async" /> },
  { id: 'agents', name: 'AI Agents', line: 'They answer and sort. You approve what matters.', href: '/services/ai-agents', pic: <Chat /> },
]

function Plan({ name, line, features, children }) {
  return <article className="plan">
    <h3>{name}</h3>
    <p className="plan-line">{line}</p>
    <ul>{features.map(f => <li key={f}><Tick />{f}</li>)}</ul>
    {children}
  </article>
}

export default function Home() {
  // The plans coming into view. The event keeps its name and its two screen sizes from when this section showed the price,
  // so the weekly funnel stays comparable (README and CLAUDE.md, "Funnel").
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
    <Shell title={homeMeta.title} over bandTitle="Turn Your Lights On.">
      <section className="hero">
        <Street hero />
        <div className="hero-in">
          <h1>Be The One People Find.</h1>
          <p>We build and run websites for small businesses. Apps and AI agents too.</p>
          <div className="actions"><Book from="hero" /><a className="btn ghost" href="#checker">Check my website</a></div>
        </div>
      </section>

      <section className="sec" id="services" aria-labelledby="services-title">
        <Anchors ids={['design', 'websites', 'search', 'seo', 'aeo', 'build', 'maintain', 'features']} />
        <div className="wrap">
          <div className="head reveal"><h2 id="services-title">Open Even When You’re Closed</h2></div>
          <div className="night">
            {evening.map(s => <figure key={s.time} className="reveal">
              <div role="img" aria-label={s.alt}>{s.pic}</div>
              <figcaption><time dateTime={s.at}>{s.time}</time><h3>{s.title}</h3><p>{s.line}</p></figcaption>
            </figure>)}
          </div>
          <p className="fine">Maple &amp; Rye is an example business.</p>
          <div className="actions reveal"><a className="btn ghost" href="/services">See all services</a></div>
        </div>
      </section>

      <section className="sec" aria-labelledby="bigger-title">
        <Anchors ids={['startups']} />
        <div className="wrap">
          <div className="head reveal"><h2 id="bigger-title">We Build Bigger Things Too</h2><p>Each one starts with a written scope and quote.</p></div>
          <Tiles items={bigger} />
        </div>
      </section>

      <Path />

      <section className="sec" id="pricing" aria-labelledby="plans-title">
        <div className="wrap">
          <div className="head reveal"><h2 id="plans-title">What You Get</h2></div>
          <div className="plans reveal">
            <Plan name={pricing.site.name} line="One flat monthly price" features={[
              'Website design and development',
              'Hosting and maintenance',
              'Content and feature updates',
              'Page titles and sitemap',
              'No upfront build fee',
            ]}>
              {WHOP.checkoutReady ? <Join from="price-card" /> : <Book from="membership" />}
            </Plan>
            <Plan name="Custom Project" line="A written quote first" features={[
              'Project planning call',
              'Written scope and timeline',
              'Custom website, app or AI agent',
              'Testing before launch',
              'Launch support',
            ]}>
              <Book from="custom-project" />
            </Plan>
          </div>
        </div>
      </section>

      <section className="sec" id="checker" aria-labelledby="checker-title">
        <div className="wrap reveal">
          <div className="head"><h2 id="checker-title">Can People Find You Now?</h2><p>A free score for Google (SEO) and AI answers (GEO), with a list of fixes. No email needed.</p></div>
          {/* A plain form, so it works before the page's JavaScript does. The checker runs it as the page opens. */}
          <form className="field" action="/grader" method="get">
            <label className="sr" htmlFor="home-site">Your website address</label>
            <input id="home-site" name="url" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck="false" autoComplete="url" placeholder="yourbusiness.com" required maxLength={300} />
            <input type="hidden" name="from" value="home" />
            <button className="btn" type="submit">Check my website</button>
          </form>
        </div>
      </section>

      <JsonLd data={faqLd} />
      <JsonLd data={planLd} />
      <Sec title="Questions" id="faq"><Faq items={faq} /></Sec>
    </Shell>
  )
}
