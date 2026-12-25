import { workSlugs, pricing, EMAIL, BOOK } from '../designs/content.jsx'
import { services, industry, locations, pricingPage, partnersPage, steps, customSteps } from '../designs/pages.jsx'
import { serviceList, siteOwnership, clients, scoped, SITE, membershipOffer, WHOP } from './facts.js'
import { Shell, PageHead, Sec, ProductRows, Client, List, Flow, Prices, Tiles, Faq, Links, JsonLd, Book, Join } from './ui.jsx'
import { Scene, Device, AgentMock, SearchMock, UpdateMock, AppMock, SearchCard, UpdateCard, DraftCard, Chat } from './Mocks.jsx'
import Grader from './Grader.jsx'
import { CHECKS } from '../lib/grade.js'

// Interior pages for Direction A. Same nav, type, buttons and closing band as the home page.
const ORG = `${SITE}/#org`
const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })) })
// The two services the website membership covers. The rest are custom projects with a written quote.
const inMembership = slug => ['web-design', 'retainers'].includes(slug)
const serviceLd = (page, name, area) => {
  const offers = inMembership(page.slug) ? membershipOffer : null
  return { '@context': 'https://schema.org', '@type': 'Service', name, serviceType: name, url: `${SITE}${page.path}`, ...(page.description ? { description: page.description } : {}), provider: { '@id': ORG }, ...(area ? { areaServed: area } : {}), ...(offers ? { offers } : {}) }
}
const faqLd = items => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })

const allServices = serviceList.map(s => [s.nav, s.line, s.path])

// The picture under each service's headline (2026-12-25): the service at work for an example business
const EXAMPLE = <p className="fine">Maple &amp; Rye is an example business.</p>
const pictures = {
  'web-design': <><Device name="redesign" h={1149} eager alt="An example bakery’s dated website beside its new one, on a laptop and a phone" />{EXAMPLE}</>,
  'ai-agents': <Scene img="ask" w={1600} h={1071} className="wide is-ask"><AgentMock /></Scene>,
  retainers: <Scene img="morning" w={1800} h={1200} at="60% 30%" className="wide"><UpdateMock /></Scene>,
  'seo-aeo': <Scene img="search" w={1800} h={1196} at="50% 42%" className="wide"><SearchMock /></Scene>,
  'ai-app-development': <><Scene img="cake-tall" w={960} h={1200} className="wide is-split"><AppMock /></Scene>{EXAMPLE}</>,
  'web-app-development': <><Device name="orders" h={1288} eager alt="An example bakery’s orders app on a laptop, with the day’s pickups and an AI summary of the morning" />{EXAMPLE}</>,
  'startup-mvp': <><Device name="first" h={1250} eager alt="The code for an example bakery’s first version on a laptop, and that version live on a phone" />{EXAMPLE}</>,
}
// Wording that differs from the other service pages
const own = {
  'ai-agents': { band: 'Want An Agent On Your Team?', what: 'What An Agent Can Do' },
  'seo-aeo': { band: 'Want People To Find You?', what: 'How We Improve Your Visibility' },
}

// One service: the headline, a picture of it, then one column to read (2026-12-11: "one-column articles")
export function ServicePage({ slug }) {
  const s = services.find(x => x.slug === slug)
  return <Shell title={s.title} within="services" bandTitle={own[slug]?.band}>
    <JsonLd data={serviceLd(s, s.name)} />
    <JsonLd data={crumbs([['Home', '/'], ['Services', '/services'], [s.nav, s.path]])} />
    <JsonLd data={faqLd(s.faq)} />
    <article aria-labelledby="article-title">
      <section className="phead has-pic"><div className="wrap">
        <h1 id="article-title">{s.h1}</h1>
        <p>{s.lede}</p>
        <div className="actions"><Book />{slug === 'seo-aeo' && <a className="btn ghost" href="/grader">Check my website</a>}</div>
        {pictures[slug]}
      </div></section>
      <div className="wrap service-article">
        <section>
          <h2>{own[slug]?.what ?? 'What You Get'}</h2>
          {s.points.map(([heading, text]) => <div className="article-point" key={heading}>
            <h3>{heading}</h3>
            <p>{text}</p>
          </div>)}
        </section>
        <section>
          <h2>{s.how ? 'How We Work' : 'How It Works'}</h2>
          {s.how ? <p>{s.how}</p> : <Flow steps={inMembership(slug) ? steps : customSteps} label="How a project runs" />}
        </section>
        <section><h2>Questions</h2><Faq items={s.faq} /></section>
        <Related path={s.path} />
      </div>
    </article>
  </Shell>
}

// The other services, linked from inside each service page (2026-11-24), so search engines and readers see how they connect.
// Website updates and Monthly care share a page, so each page is listed once.
function Related({ path }) {
  return <nav aria-label="Related services"><h2>More Services</h2><Links items={onePerPage.filter(x => x.path !== path).map(x => [x.nav, x.path])} /></nav>
}

// The hub's tiles. Website updates and Monthly care share a page, so that page gets one tile.
const tile = (slug, pic) => { const x = serviceList.find(v => v.slug === slug); return { name: x.nav, line: x.line, href: x.path, pic } }
const shot = (name, h) => <img src={`/home/window/${name}.webp`} alt="" width="2000" height={h} loading="lazy" decoding="async" />
const tiles = [
  tile('web-design', shot('redesign', 1149)),
  tile('ai-agents', <Chat />),
  tile('website-updates', <Scene img="morning" w={1800} h={1200} at="76% 30%"><UpdateCard /></Scene>),
  tile('seo-aeo', <Scene img="search" w={1800} h={1196} at="50% 40%"><SearchCard /></Scene>),
  tile('ai-app-development', <Scene img="cake-tall" w={960} h={1200} at="50% 22%"><DraftCard /></Scene>),
  tile('web-app-development', shot('orders', 1288)),
  tile('startup-mvp', shot('first', 1250)),
]
// One short paragraph per service on the hub, taken from that service page's own lede (and its "how", where it has one).
// Website updates and Monthly care share a page, so each page appears once.
const onePerPage = serviceList.filter((x, i, all) => all.findIndex(y => y.path === x.path) === i)
const hubServices = onePerPage.map(x => { const s = services.find(v => v.path === x.path); return [s.name[0].toUpperCase() + s.name.slice(1), [s.lede, s.how].filter(Boolean).join(' '), x.path] })

// Hub FAQ: every answer restates facts already published elsewhere on the site (home, service pages, llms.txt).
const hubFaq = [
  ['What does SparkTech Studios do?', 'We design, build and run websites and get them found on Google and in AI answers. We also build AI agents, AI apps, web apps and startup MVPs.'],
  ['What does it cost?', scoped],
  ['What is included in the membership?', pricing.site.scope],
  ['How do I start?', 'Book a call from any page, or email us. We reply within two business days. After the call we send a written scope: what we build, what it costs and when. Access and support are included in the scope.'],
  siteOwnership,
  ['How do I pay?', 'By card through Whop.'],
  ['Do you build AI apps and AI agents?', 'Yes. We set up AI agents that answer customers, sort requests and follow up, with a person approving what matters. We also build AI web apps where the AI does the main job.'],
  ['Do you promise first place on Google?', 'No. We fix what holds a site back, write pages that answer real questions and make your facts easy to cite. No rankings are promised.'],
]

export function ServicesHub() {
  return <Shell title="Website, SEO, GEO and AI Agent Services | SparkTech Studios" active="services">
    <JsonLd data={crumbs([['Home', '/'], ['Services', '/services']])} />
    <JsonLd data={faqLd(hubFaq)} />
    <PageHead h1="What We Build" lede="Websites, AI agents, updates and search, plus the apps around them." cta={false} />
    {/* 2026-11-24: Book a call first, then the Whop membership (Spencer: "Add it, keep Book a call first") */}
    <Sec className="first"><Tiles items={tiles} className="all" />{EXAMPLE}<p className="note reveal">{scoped}</p>{WHOP.checkoutReady && <div className="actions reveal"><Book from="services-hub" /><Join from="services-hub" /></div>}</Sec>
    <Sec title="What Each One Is"><List items={hubServices} /></Sec>
    <Sec title="Common Questions"><Faq items={hubFaq} /></Sec>
  </Shell>
}

export function IndustryPage() {
  const s = industry
  return <Shell title={s.title} active="services">
    <JsonLd data={serviceLd(s, 'Website design for law firms, financial advisors and medical practices')} />
    <JsonLd data={crumbs([['Home', '/'], ['Law, finance and medical', s.path]])} />
    <PageHead h1={s.h1} lede={s.lede} />
    <Sec title="Who It’s For"><List items={s.points} /><p className="note reveal">{s.note}</p></Sec>
  </Shell>
}

export function LocationPage({ slug }) {
  const l = locations.find(x => x.slug === slug)
  const area = ['new-york-city', 'manhattan', 'brooklyn'].includes(l.slug) ? { '@type': 'City', name: 'New York', containedInPlace: { '@type': 'State', name: 'New York' } } : { '@type': 'AdministrativeArea', name: `${l.place}, NY` }
  return <Shell title={l.title}>
    <JsonLd data={serviceLd(l, `Web and AI app development in ${l.place}`, [area])} />
    <JsonLd data={crumbs([['Home', '/'], [l.place, l.path]])} />
    <PageHead h1={l.h1} lede={l.lede} />
    <Sec title="What We Build"><List items={allServices} /></Sec>
    <Sec title="One Plain Price"><Prices keys={['site']} /><p className="note reveal">{scoped}</p></Sec>
    <Sec title="Nearby"><Links items={l.near.map(n => { const x = locations.find(y => y.slug === n); return [x.place, x.path] })} /></Sec>
  </Shell>
}

export function WorkHub() {
  return <Shell title="Work | SparkTech Studios" active="work" bandTitle="Want Something Built Like This?">
    <JsonLd data={crumbs([['Home', '/'], ['Work', '/work']])} />
    <PageHead h1="Our Work" lede="Products we built and run, and sites we built for clients." cta={false} />
    <Sec><ProductRows slugs={workSlugs} /></Sec>
    <Sec title="For Clients"><Client c={clients[0]} /></Sec>
  </Shell>
}

export function PricingPage() {
  const s = pricingPage
  return <Shell title={s.title} active="pricing" bandTitle="Want A Number For Your Project?">
    <JsonLd data={crumbs([['Home', '/'], ['Pricing', s.path]])} />
    <PageHead h1="One Plain Price" lede="For small businesses. No build fee, no tiers." />
    <Sec title="Small Business Website"><Prices keys={['site']} scopes={{ site: pricing.site.scope }} /></Sec>
    <Sec title="Everything Else"><p className="read center reveal" style={{ fontSize: 19 }}>{scoped} No two are the same size.</p></Sec>
  </Shell>
}

export function PartnersPage() {
  const s = partnersPage
  return <Shell title={s.title} active="partners" bandTitle="Have A Client Or A Cohort In Mind?">
    <JsonLd data={crumbs([['Home', '/'], ['Partners', s.path]])} />
    <PageHead h1={s.h1} lede={s.lede} />
    <Sec title="Who It’s For"><List items={s.who} /></Sec>
    <Sec title="What We Build"><Links items={onePerPage.map(x => [x.nav, x.path])} /></Sec>
    <Sec title="How It Runs"><Flow steps={s.how} label="How a partner project runs" /></Sec>
  </Shell>
}

// /grader: the free website grader on its own page, then what it checks
const checkNotes = {
  mobile: 'Whether the page fits a phone screen and lets people zoom.',
  https: 'Whether the site loads over a secure connection.',
  cta: 'Whether a visitor can see how to call, email, book or buy.',
  alt: 'Whether images have the descriptions Google and screen readers rely on.',
  schema: 'Whether the page labels your business details for Google and AI tools.',
  ai: 'Whether ChatGPT, Claude, Perplexity and Google AI are allowed to read the site.',
  links: 'Whether the links on the homepage lead somewhere.',
  title: 'The headline people see in Google and on the browser tab.',
  description: 'The two lines under your name in search results.',
  h1: 'One clear heading that says what the page is about.',
  og: 'What shows when someone texts or posts your link.',
  entity: 'Whether your structured data says who you are (name, website, phone, email, address) in a form AI answers can quote.',
  text: 'Whether your words are in the page itself. Most AI crawlers do not run JavaScript.',
  faq: 'Whether the page answers the questions people ask AI tools, ideally with FAQ structured data.',
  llms: 'Whether you have an llms.txt file, a plain summary of your business for AI tools.',
}
export function GraderPage() {
  return <Shell title="Free SEO and GEO Checker | SparkTech Studios" className="st-grader" active="grader" bandTitle="Want Us To Fix Your Site?">
    <JsonLd data={crumbs([['Home', '/'], ['SEO and GEO checker', '/grader']])} />
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'SparkTech SEO and GEO Checker', url: `${SITE}/grader`, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, provider: { '@id': ORG } }} />
    <PageHead h1="Free SEO And GEO Checker" lede="Enter your website address for two scores and a ranked list of fixes. SEO checks search basics like page titles and mobile setup. GEO checks how easily AI tools can read and cite your site. No email needed." cta={false}>
      <Grader where="page" />
    </PageHead>
    <Sec title="What We Check For Google"><List items={CHECKS.filter(c => c.group === 'seo').map(c => [c.label, checkNotes[c.id]])} /></Sec>
    <Sec title="What We Check For AI Answers"><List items={CHECKS.filter(c => c.group === 'aeo').map(c => [c.label, checkNotes[c.id]])} /></Sec>
    {/* 2026-11-24: from the report to what we do about it */}
    <Sec title="After The Report"><Links items={[['How we do SEO and GEO', '/services/seo-aeo'], ['Website updates', '/services/retainers'], ['All services', '/services']]} /></Sec>
  </Shell>
}

// What this site actually does with data, and nothing more. Update if analytics, a form, or any third party is added.
export function Privacy() {
  return <Shell title="Privacy | SparkTech Studios" bandTitle="Questions About Your Data?" bandLine="Email us and a person will answer within two business days.">
    <PageHead h1="Privacy Kept Simple" lede="No ads and no tracking cookies. We count page views without knowing who you are." cta={false} />
    <section className="sec"><div className="wrap prose">
      <h2>What We Collect</h2>
      <p>While you browse, Vercel Web Analytics counts page views, button clicks, whether the plans come into view, and finished bookings. It sets no cookies and does not identify you: a booking is counted with the button you used and the campaign link you arrived from, never your name or email. If you email us, we get what you send.</p>
      <h2>Booking A Call</h2>
      <p>Book a call opens Calendly’s booking window on top of this page, or Calendly’s site in a new tab if the window has not loaded yet. So it opens quickly, each page loads Calendly’s small booking script in the background as it loads; that is an ordinary web request to Calendly. If you book, Calendly collects your name, email, and the time you pick, under <a href="https://calendly.com/privacy" target="_blank" rel="noreferrer">Calendly’s privacy policy</a>, and shares the booking with us. Calendly may set its own cookies inside the booking window.</p>
      <h2>Paying Through Whop</h2>
      <p>The membership is paid on Whop’s checkout. Whop takes your payment details and email under <a href="https://whop.com/privacy/" target="_blank" rel="noreferrer">Whop’s privacy policy</a>, and tells us who paid, so we can start your work. If you use a button that opens Whop, we count the click the same way we count the other buttons.</p>
      <h2>The Website Grader</h2>
      <p>When you grade a site, our server fetches that site’s public homepage, its robots.txt and its llms.txt. We don’t keep the address or the result. The full report is shown on the page, and we never ask for your email. If you start from the box on the home page, or from a link we sent you, the check runs as the page opens, and the address is removed before the visit is counted.</p>
      <h2>What We Do With It</h2>
      <p>We use it to reply and to talk about your project. We don’t sell it, rent it, or add you to a mailing list.</p>
      <h2>Hosting</h2>
      <p>The site is hosted on Vercel, which keeps standard server logs. Fonts are served from this site.</p>
      <h2>Deleting Your Data</h2>
      <p><a href={`mailto:${EMAIL}`}>Email us</a> and we will delete what we hold.</p>
    </div></section>
  </Shell>
}

// Terms of use for the website (2026-11-21). Plain, general terms for a studio's marketing site, written by us and
// TODO(Spencer): have a lawyer review before relying on it. No governing-law or liability-cap clause: that is his call.
export function Terms() {
  return <Shell title="Terms | SparkTech Studios" bandTitle="Questions About These Terms?" bandLine="Email us and a person will answer within two business days.">
    <PageHead h1="Terms Of Use" lede="The ground rules for using this website. Project work is covered by its own written scope." cta={false} />
    <section className="sec"><div className="wrap prose">
      <h2>Who We Are</h2>
      <p>This site is run by SparkTech Studios, Inc. By using it you agree to these terms.</p>
      <h2>Using The Site</h2>
      <p>You can browse, read and share links to any page. Please don’t try to break the site, overload it, or use it to send spam or anything unlawful.</p>
      <h2>The SEO And GEO Checker</h2>
      <p>The checker reads a site’s public homepage and gives a score and a list of suggested fixes. It’s general guidance, not a guarantee of rankings or results. Only check sites you’re allowed to check.</p>
      <h2>Our Work And Words</h2>
      <p>The text, designs and images on this site belong to SparkTech Studios unless they say otherwise. Other companies’ names and marks belong to their owners.</p>
      <h2>Projects</h2>
      <p>Nothing on this site is an offer or a contract. What we build, what it costs, when, and who owns what are set in a written scope that we both agree to before work starts.</p>
      <h2>Links Elsewhere</h2>
      <p>Some links go to other sites, like Calendly for booking a call and Whop for paying. Those sites have their own terms.</p>
      <h2>No Promises Beyond This Page</h2>
      <p>We work to keep the site accurate and up, but it’s provided as is, and we may change it or these terms at any time. The latest version always lives on this page.</p>
      <h2>Contact</h2>
      <p><a href={`mailto:${EMAIL}`}>Email us</a> with any question about these terms.</p>
    </div></section>
  </Shell>
}

export function NotFound() {
  return <Shell title="Not here | SparkTech Studios" bandTitle="Have Something To Build?">
    <section className="phead"><div className="wrap">
      <h1>That Page Isn’t Here</h1>
      <p>It may have moved, or it never existed.</p>
      <div className="actions"><a className="btn" href="/">Back to the studio</a><a className="btn ghost" {...BOOK}>Book a call</a></div>
    </div></section>
    <Sec title="Try These"><Links items={[['Services', '/services'], ['Plans', '/#pricing'], ['SEO and GEO checker', '/grader']]} /></Sec>
  </Shell>
}

