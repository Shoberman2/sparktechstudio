import { useSyncExternalStore } from 'react'

const services = [
  {
    label: 'Websites',
    ids: ['design', 'websites', 'search', 'seo', 'aeo', 'build', 'maintain', 'features'],
    heading: 'Make A Strong First Impression.',
    line: 'A site that makes it easy to understand what you do, get in touch, and come back.',
    href: '/services/web-design',
    details: [
      ['Design and build', 'A site shaped around your customers', '/services/web-design'],
      ['Monthly care', 'Hosting, fixes and changes', '/services/retainers'],
      ['Search visibility', 'How SEO and GEO work', '/services/seo-aeo'],
    ],
  },
  {
    label: 'AI agents',
    ids: ['agents'],
    heading: 'Give Repetitive Work To Software.',
    line: 'Set up an agent to answer questions, sort requests, or follow up within rules you control.',
    href: '/services/ai-agents',
    details: [
      ['Intake', 'Collect the details it needs'],
      ['Follow-through', 'Take the actions you authorize'],
      ['Exceptions', 'Stop when a request falls outside its rules'],
    ],
  },
  {
    label: 'Apps',
    ids: ['apps', 'startups'],
    heading: 'Put Your Idea To Work.',
    line: 'Build a customer app, internal tool, or first version around the job it needs to do.',
    href: '/services/web-app-development',
    details: [
      ['AI apps', 'Build a product around an AI feature', '/services/ai-app-development'],
      ['Web apps', 'Give customers or your team a tool for their work', '/services/web-app-development'],
      ['Startup MVPs', 'Launch a first version people can use', '/services/startup-mvp'],
    ],
  },
]

const currentHash = () => window.location.hash.slice(1)
const serverHash = () => ''
function subscribeToHash(update) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

export default function ServiceSelector() {
  const hash = useSyncExternalStore(subscribeToHash, currentHash, serverHash)
  const active = services.find(service => service.ids.includes(hash)) ?? services[0]

  return (
    <section className="sec day-services" id="services" aria-labelledby="service-title">
      <div className="wrap">
        {services.flatMap(service => service.ids).map(id => <span className="day-service-anchor" key={id} id={id} />)}
        <h2 id="service-title">What We Build</h2>
        <nav className="day-choices" aria-label="Services">
          {services.map(service => (
            <a key={service.label} href={`#${service.ids[0]}`} aria-current={service === active ? 'true' : undefined}>
              {service.label}
            </a>
          ))}
        </nav>
        {services.map(service => (
          <div key={service.label} hidden={active !== service} className="day-service-panel">
            <div>
              <h3>{service.heading}</h3>
              <p>{service.line}</p>
              <a className="day-link" href={service.href}>Explore {service.label.toLowerCase()}</a>
            </div>
            <dl>
              {service.details.map(([label, detail, href]) => (
                <div key={label}>
                  <dt>{href ? <a href={href}>{label}</a> : label}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  )
}
