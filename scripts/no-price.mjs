// Finds a stated price in anything the site publishes. Spencer, 2026-12-25: "Don't mention the price outright in the
// website." Used by the build (scripts/prerender.mjs), which fails on a match, and by tests/price.test.js.
const decode = s => s.replace(/&nbsp;|&#160;|\u00a0/g, ' ').replace(/&#0*36;|&#x24;|&dollar;/gi, '$').replace(/&quot;/g, '"')

const NUMBER = '\\d[\\d,]*(?:\\.\\d+)?'
const COPY = [
  new RegExp(`(?:US\\$|\\$|\\bUSD|€|£)\\s?${NUMBER}`, 'i'), // $500, USD 500, $2,500
  new RegExp(`\\b${NUMBER}\\s?(?:dollars?|bucks|USD)\\b`, 'i'), // 500 dollars
  /\b\d{2,}[\d,]*[\s-]?(?:\/|a|per|each|every)[\s-]?(?:mo|month|yr|year)\b/i, // 500 a month, 500/mo, a 500-a-month plan
  // a 500 monthly membership, or "500 monthly." on its own, but not "500 monthly visits"
  /\b\d{3,}[\d,]* monthly(?: website)? (?:price|plan|membership|fee)\b|\b\d{3,}[\d,]* monthly(?=\s*(?:[^\s\w]|$))/i,
]
// Structured data and code. The free checker's price of 0 is the one exception.
const FIELD = /["']?\b(?:price|minPrice|maxPrice|lowPrice|highPrice)["']?\s*[:=]\s*["'`]?(?!0\b)\d/i

const around = (text, m) => text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 30).trim()
const first = (text, patterns) => { for (const p of patterns) { const m = text.match(p); if (m) return around(text, m) } return null }

// Pages and text files: once as written, which covers titles, descriptions and structured data, and once with the tags
// taken out, in case the sign and the number sit in different elements.
export function priceInPage(html) {
  const text = decode(html).replace(/\s+/g, ' ')
  return first(text, [...COPY, FIELD]) || first(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), COPY)
}

// Scripts repeat the pages' words once they load. Minified code can hold a harmless `$1`, so a dollar sign there needs two
// digits or more after it.
export function priceInScript(js) {
  return first(decode(js), [new RegExp('\\$\\s?\\d[\\d,]*\\d', 'i'), ...COPY.slice(1), /\bUSD\s?\d/i, FIELD])
}
