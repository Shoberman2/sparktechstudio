// Concrete pictures of each service, built in HTML and CSS with the site's own tokens (white, ink, one gold).
// Each one shows the work itself, not art. Example text is plain and generic: no invented stats, rankings or clients.
// 2026-12-25 (One Lit Window): the interface sits on a photograph (Scene), or the devices are drawn whole (Device). Maple &
// Rye Bakery is one example business used throughout, and the pages that show it say so.

// A photograph with one piece of interface on it: the picture is the place, the card is what the site does there.
export const Scene = ({ img, w, h, at, className = '', children }) => <div className={`scene ${className}`.trim()}>
  <img className="scene-bg" src={`/home/window/${img}.webp`} alt="" width={w} height={h} loading="lazy" decoding="async" style={at && { objectPosition: at }} />
  {children}
</div>

// A picture of real devices (scripts/scenes). Phones get a portrait picture with the devices drawn larger.
export const Device = ({ name, w = 2000, h, alt, eager = false }) => <picture className="device">
  <source media="(max-width: 700px)" srcSet={`/home/window/${name}-m.webp`} width="1080" height="1350" />
  <img src={`/home/window/${name}.webp`} alt={alt} width={w} height={h} decoding="async" loading={eager ? undefined : 'lazy'} />
</picture>

// The same picture in a tile, where it is much smaller. The tile's own words name it.
export const Shot = ({ name, h }) => <img src={`/home/window/${name}.webp`} srcSet={`/home/window/${name}-s.webp 1100w, /home/window/${name}.webp 2000w`} sizes="(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 760px" alt="" width="2000" height={h} loading="lazy" decoding="async" />

const Lens = () => <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m12.2 12.2 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>

// The small cards: one evening at the example bakery (home), and the service tiles (/services). What they show is what a
// website includes: being found, a page about the thing, a request form. Taking orders or payments is scoped separately,
// so nothing here says the site takes the order.
export const SearchCard = () => <div className="card"><p className="card-q"><Lens /><span>birthday cake near me</span></p><p>mapleandrye.com</p><p className="card-hit">Maple &amp; Rye Bakery</p><p>Birthday cakes made to order. Pick up from 7am.</p></div>
export const CakeCard = () => <div className="card"><div className="card-item"><img src="/home/window/cake.webp" alt="" width="252" height="252" loading="lazy" decoding="async" /><div><p><b>Chocolate cake</b></p><p>Serves twelve</p><p>Made to order</p></div></div><p className="card-go">Ask for Saturday</p></div>
export const RequestCard = () => <div className="card"><p>New request</p><p><b>Chocolate cake, serves twelve</b></p><p>Wants it Saturday, 10am</p></div>
export const UpdateCard = () => <div className="card"><p>Change request</p><p><b>Update our holiday hours</b></p><p className="mk-done"><Check />Done and live</p></div>
export const DraftCard = () => <div className="card"><p>Drafted answer</p><p><b>No nuts in the recipe, but we bake with almonds in the same kitchen.</b></p><p>Source: kitchen allergen list</p></div>

// AI agents: the example bakery's texts, answered at night, with the baker still confirming
export const Chat = () => <div className="chat"><p><b>Maple &amp; Rye</b></p><p className="me">Do you do birthday cakes? I need one for Saturday.</p><p>We do. Chocolate or vanilla, and for how many?</p><p className="me">Chocolate, for twelve.</p><p>Got it. I’ll check with the baker and confirm tonight.</p></div>

const Check = () => <svg className="mk-check" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="10" /><path d="M5.5 10.2l3 3 6-6.4" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>

// Websites: a real site we built, in a plain browser frame
export function SiteMock() {
  return <figure className="mk mk-browser">
    <div className="mk-bar" aria-hidden="true"><span className="mk-dots"><i /><i /><i /></span><span className="mk-url">utern.ai</span></div>
    <a href="/work/utern" tabIndex={-1}><img src="/work/utern/og.jpg" alt="The UTern website, which we designed and built" width="1200" height="630" loading="lazy" decoding="async" /></a>
  </figure>
}

// AI agents: an inbox where the agent answers a question and logs the lead
export function AgentMock() {
  return <figure className="mk mk-inbox" aria-label="An AI agent answering a customer email and logging the lead">
    <div className="mk-head"><strong>Inbox</strong><span>SparkTech Studios</span></div>
    <div className="mk-mail">
      <p className="mk-from"><strong>Dana Ruiz</strong><span>9:14 pm</span></p>
      <p className="mk-subj">Do you build sites for restaurants?</p>
      <p>We need a new site with our menu and online reservations. What would that cost?</p>
    </div>
    <div className="mk-mail mk-reply">
      <p className="mk-from"><strong>Agent reply</strong><span>9:15 pm</span></p>
      <p>Yes, we do. We build the site, keep it running and make your updates. Want to book a call to talk it through?</p>
    </div>
    <p className="mk-done"><Check />Lead logged: Dana Ruiz, restaurant website</p>
  </figure>
}

// Website updates: a short change request marked done, with the text before and after
export function UpdateMock() {
  return <figure className="mk mk-update" aria-label="A website change request, done">
    <div className="mk-mail">
      <p className="mk-from"><strong>Change request</strong><span>Mon</span></p>
      <p className="mk-subj">Update our holiday hours</p>
      <p>Closed on Thanksgiving, please. Same hours every other day.</p>
    </div>
    <div className="mk-reply">
      <p className="mk-label">On your site</p>
      <p className="mk-old">Open every day, 9am to 6pm.</p>
      <p className="mk-new">Open 9am to 6pm. Closed on Thanksgiving.</p>
    </div>
    <p className="mk-done"><Check />Done and live</p>
  </figure>
}

// AI apps: the bakery's questions app. The AI reads the question and drafts the answer from the shop's own records, shows
// where it came from, and a person sends it.
export function AppMock() {
  return <figure className="mk mk-app" aria-label="An example app: a customer’s allergy question, the answer the AI drafted with its sources, and a person who sends it">
    <div className="mk-mail">
      <p className="mk-from"><strong>Priya</strong><span>8:02 am</span></p>
      <p className="mk-subj">Is the chocolate cake safe with a nut allergy?</p>
    </div>
    <div className="mk-reply">
      <p className="mk-label">Drafted answer</p>
      <p>There are no nuts in the recipe, but we bake with almonds in the same kitchen, so we can’t promise it’s nut free.</p>
      <p className="mk-cite">Sources: <strong>cake recipe</strong>, <strong>kitchen allergen list</strong></p>
    </div>
    <p className="mk-acts"><span>Send</span><span>Edit</span></p>
  </figure>
}

// SEO and AEO: one search result and one AI answer, both pointing at the same business site
export function SearchMock() {
  return <figure className="mk mk-search" aria-label="A Google result and an AI answer, both citing the business site">
    <div className="mk-g">
      <p className="mk-query">family dentist near me</p>
      <p className="mk-site">yourpractice.com</p>
      <p className="mk-title">Family Dentist, Open Saturdays</p>
      <p>Cleanings, fillings and kids’ visits. Most insurance taken. Book online.</p>
    </div>
    <div className="mk-ai">
      <p className="mk-label">AI answer</p>
      <p>A family practice near you sees kids and adults, takes most insurance, and lets you book online.</p>
      <p className="mk-cite">Source: <strong>yourpractice.com</strong></p>
    </div>
  </figure>
}

