# SparkTech Studios

[Visit SparkTech Studios](https://www.sparktechstudio.com) to see our work and talk to us about a project.

We design, build and maintain websites for businesses. We also build web apps, AI agents and early versions of startup products. We also offer search optimization for Google and AI search tools.

## Run the website locally

Use Node.js and npm from the project root. Install from the lockfile and start the Vite development server.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a visual check, follow the links from the homepage to the services and work pages. Avoid submitting real enquiries while testing.

## Check the production build

```sh
npm run lint
npm run build
npm run preview
```

The build compiles the React client, builds the server rendering entry and runs `scripts/prerender.mjs`. Check the preview in a narrow mobile viewport and on desktop. Load an interior page directly and refresh it. The local preview covers the built frontend. Check hosting rules and server integrations separately before any release.

## UTM naming for outreach

Links in cold outreach carry four params. `src/lib/utm.js` reads them from the landing URL, keeps them for the browser session, adds them to the booking link when it is clicked (once `CALENDLY_URL` in `src/designs/content.jsx` is set; the email fallback is left alone), and `getUtm()` supplies them for the contact form payload (`utm` object, which `api/contact.js` prints in the email). Vercel Web Analytics records the full landing URL, so visits are counted by lane.

| Param | Values | Meaning |
| --- | --- | --- |
| `utm_source` | `smartlead`, `contactform`, `linkedin` | the tool or channel that sent it |
| `utm_medium` | `email`, `form`, `dm` | the kind of message |
| `utm_campaign` | `<lane>`, e.g. `local-dentists`, `local-shops` | the audience list, lowercase, hyphenated |
| `utm_content` | optional, e.g. `step1`, `followup` | which message in the sequence |

Example: `https://www.sparktechstudio.com/local?utm_source=smartlead&utm_medium=email&utm_campaign=local-dentists&utm_content=step1`

### Personal checker links

`/grader?url=<their website>` runs the free SEO and AEO check for that site as soon as the page opens, so a message can say "here's your score" and link straight to it. Add the usual utm params so the visit is counted by lane:

`https://www.sparktechstudio.com/grader?url=joesbakery.com&utm_source=smartlead&utm_medium=email&utm_campaign=checker-links&utm_content=step1`

In Smartlead, put the lead's website variable after `url=` (for example `url={{website}}`) so every lead gets their own link. A plain domain works; a full address with `https://` or a path should be URL-encoded. Anything that does not look like a website address is ignored and the page just shows the empty checker.

The box on the home page opens the same address with `&from=home` added, and those runs are counted with `where: home` (clicks in their results as `grader-home`), so they never mix with the outreach links.

Analytics never stores the address: `src/main.jsx` removes the `url` param before page views and events are sent (utm_* stay). Link runs are counted as `grader_run` / `grader_done` with `where: link`, and clicks in their results as `book_call` / `fix_kit_click` from `grader-link`. Judge the links by: tagged visits to /grader, `grader_done` with `where: link`, then `fix_kit_click`, `book_call` and `call_booked` from `grader-link`.
