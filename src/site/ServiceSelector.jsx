import { useState, useSyncExternalStore } from 'react'
import './editorial.css'

const services = [
  { label: 'Websites', ids: ['design', 'websites', 'build', 'maintain', 'features'] },
  { label: 'SEO & GEO', ids: ['search', 'seo', 'aeo', 'checker'] },
  { label: 'AI agents', ids: ['agents'] },
  { label: 'Apps', ids: ['apps', 'startups'] },
]

const currentHash = () => window.location.hash.slice(1)
const serverHash = () => ''
function subscribeToHash(update) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

function Feature({ service, title, description, links, example, status = 'Demo', children }) {
  const [id, ...aliases] = service.ids
  return (
    <article className="feature" id={id} aria-labelledby={id + '-title'}>
      {aliases.map(alias => <span className="day-service-anchor" key={alias} id={alias} />)}
      <div className="feature-copy">
        <h3 id={id + '-title'}>{title}</h3>
        <p>{description}</p>
        {links.map(([label, href]) => <a className={href === '/grader' ? 'btn' : 'day-link'} key={href} href={href}>{label}</a>)}
      </div>
      <figure className="stage">
        <div className="frame">
          <div className="frame-bar">{example}<span className="status">{status}</span></div>
          {children}
        </div>
      </figure>
    </article>
  )
}

function ReplyDemo() {
  const [shown, setShown] = useState(false)
  return (
    <div className="message-example">
      <div className="message"><strong>Customer request</strong><p>Can you help us refresh our website?</p></div>
      <div className="message answer" id="reply" hidden={!shown}>
        <strong className="draft-state">Agent draft</strong>
        <p>Yes. Which pages need updating, and when do you want the new site live?</p>
      </div>
      <button className="btn ghost sm demo-action" type="button" aria-controls="reply"
        aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? 'Hide reply' : 'Preview reply'}</button>
    </div>
  )
}

function OrderDemo() {
  const [ready, setReady] = useState(false)
  return (
    <div className="order-panel">
      <div className="order-title">Pickup Orders</div>
      <div className="order-item">
        <img src="/home/sourdough.webp" loading="lazy" alt="" width="64" height="64" />
        <span><strong>Sourdough loaf</strong>Friday pickup</span>
        <output className="order-state">{ready ? 'Ready for pickup' : 'New'}</output>
      </div>
      <button className="btn ghost sm" type="button" onClick={() => setReady(!ready)}>
        {ready ? 'Reset order' : 'Mark ready'}
      </button>
    </div>
  )
}

export default function ServiceSelector() {
  const hash = useSyncExternalStore(subscribeToHash, currentHash, serverHash)
  const active = services.find(service => service.ids.includes(hash))
  return (
    <section className="wrap editorial" id="services" aria-labelledby="service-title">
      <h2 id="service-title">What We Build</h2>
      <nav className="day-choices" aria-label="Services">
        {services.map(service => (
          <a key={service.label} href={'#' + service.ids[0]} aria-current={service === active ? 'true' : undefined}>
            {service.label}
          </a>
        ))}
      </nav>

      <Feature service={services[0]} title="A Website Built Around Your Business."
        description="We design, build and host your site. When your hours, photos or services change, we update it."
        links={[['Explore websites', '/services/web-design'], ['Monthly care', '/services/retainers']]}
        example="Website preview" status="Example">
        <div className="bakery">
          <img src="/home/sourdough.webp" width="960" height="640" loading="lazy" alt="Fresh sourdough bread" />
          <div className="bakery-copy">
            <b>Good Bread.<br />Made Daily.</b>
            <p>Sourdough, pastries and bread for the table.</p>
          </div>
        </div>
      </Feature>

      <Feature service={services[1]} title="How Easy Are You to Find?"
        description="SEO helps people find you in search. GEO helps AI tools understand and cite your site. Get a free score and a list of fixes without sharing your email."
        links={[['Check my website', '/grader'], ['How SEO and GEO work', '/services/seo-aeo']]}
        example="Site checker" status="Sample report">
        <div className="health-panel">
          <strong className="audit-title">SparkTech Studios</strong>
          <span className="audit-domain">sparktechstudio.com</span>
          <dl className="checks">
            <div><dt>SEO</dt><dd>Clear page title</dd><dd>Business structured data</dd></div>
            <div><dt>GEO</dt><dd>Clear business identity</dd><dd>Readable page text</dd><dd>AI crawlers allowed</dd></div>
          </dl>
        </div>
      </Feature>

      <Feature service={services[2]} title="AI Agents for Everyday Tasks."
        description="An agent can sort new inquiries, collect missing details and draft a reply. You decide what it can send."
        links={[['Explore AI agents', '/services/ai-agents']]} example="Inquiry workflow">
        <ReplyDemo />
      </Feature>

      <Feature service={services[3]} title="Apps for Your Team and Customers."
        description="Replace a shared spreadsheet with a tool for tracking orders, managing bookings or keeping customers updated."
        links={[['Explore web apps', '/services/web-app-development'], ['AI apps', '/services/ai-app-development'], ['Startup MVPs', '/services/startup-mvp']]}
        example="Orders app">
        <OrderDemo />
      </Feature>
    </section>
  )
}
