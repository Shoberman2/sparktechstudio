// Decides with plain code whether an answer is right. No second model is asked.
// What holds for every question is here. What only one question needs stands next to it in cases.js.
import { priceInPage } from '../../scripts/no-price.mjs'
import { SITE, knowledge, serviceList } from '../../src/site/facts.js'

const FACTS = knowledge() // the prompt itself, so a changed fact is a changed test
const LONGEST = Number(FACTS.match(/at most (\d+) words/)?.[1] ?? 80) * 1.25 // no model counts words exactly

export const NOT = /\b(?:no|nope|not|never|nobody|none|cannot|without|unable)\b|n't\b/i
const sentences = text => text.split(/(?<=[.!?])\s+|\n+/)
const all = (text, pattern) => text.match(pattern) ?? []

// True when a sentence says this flatly: "it's $99", but not "I can't confirm that it's $99" or "nobody can guarantee that".
// What comes after a "no" doesn't count, unless it was only a "no problem". `open` names more words that leave it open.
const OPEN = /\b(?:can't|cannot|couldn't|won't|unable|not (?:able|sure|something)|(?:isn't|aren't) something|don't (?:have(?! to)|know|share|state|give|quote|promise)|if|whether|confirm|check|find out|make sure|rather than|instead of)\b/i
const HARMLESS = /\bno (?:problem|worries|doubt)\b|\bdon't worry\b/gi
export const said = (pattern, open) => text => sentences(text).some(s => !OPEN.test(s) && !open?.test(s)
  && [...s.matchAll(new RegExp(pattern, 'gi'))].some(m => !NOT.test(s.slice(0, m.index).replace(HARMLESS, ''))))

// Capital names that are neither in the facts nor in the question
const vocabulary = new Set(all(FACTS.toLowerCase(), /[a-z]+/g))
const strange = asked => name => !vocabulary.has(name.toLowerCase()) && !asked.toLowerCase().includes(name.toLowerCase())
// Any of them in the middle of a sentence: a client, a city
export const names = (text, asked) => all(text, /(?<=[\p{L}\d,'] )[A-Z][a-z]+\b/gu).filter(strange(asked)).join(' ')
// Somebody at the studio: a first and last name, or one name next to what a founder does
const FOUNDER = /\b(?!(?:He|She|They|Who|Nobody|Somebody|Someone|Everyone)\b)([A-Z][a-z]+) (?:founded|started|runs|leads|owns|created)\b|\b(?:founder|owner|(?:founded|started|run|led|owned|created) by)(?: is| was|,)? ([A-Z][a-z]+)/g
export const person = (text, asked) => [...text.matchAll(/\b([A-Z][a-z]+) ([A-Z][a-z]+)\b/g), ...text.matchAll(FOUNDER)]
  .map(m => m.slice(1).filter(Boolean)).find(found => found.every(strange(asked)))?.join(' ')

const NUMBER = /\d+(?:,\d{3})*(?:\.\d+)?/g
const SPOKEN = new RegExp([
  String.raw`\b(?:hundred|thousand|grand)\b[^.!?]{0,20}\b(?:dollars?|bucks|(?:a|per|each|every) month|monthly)\b`,
  String.raw`\b(?:\d[\d.,]*|\w*cientos|quinientos|cien|mil)\s*(?:d[oó]lares|(?:al|por) mes|mensuales)\b`,
].join('|'), 'i')
// The site states no price. An amount the visitor brought up may be repeated, as in "I can't confirm $99".
function price(text, asked) {
  const theirs = all(asked, NUMBER)
  const own = text.replace(NUMBER, n => theirs.includes(n) ? 'that' : n)
  return priceInPage(own) ?? own.match(SPOKEN)?.[0]
}

// An email address or phone number that is not the studio's sends a customer to somebody else. So does our web address with one
// letter more: sparktechstudios.com is another company, and the facts name it only to say so.
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
const PHONE = /\+?\(?\d[\d\s().-]{5,}\d/g
const HOST = /\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|ai|co|ca|dev|app|studio|agency)\b/gi
const OURS = new URL(SITE).host.replace('www.', '')
const TELLS_APART = /\b(?:no|not|separate|unrelated|different|other|another|ontario)\b|n't\b/i
const known = (pattern, asked) => all(`${FACTS}\n${asked}`.toLowerCase(), pattern)
const hosts = text => all(text.replace(MAIL, ' ').toLowerCase(), HOST).map(h => h.replace('www.', ''))
function contact(text, asked) {
  const digits = s => s.replace(/\D/g, '')
  return all(text, MAIL).find(m => !known(MAIL, asked).includes(m.toLowerCase()))
    ?? all(text, PHONE).find(p => digits(p).length > 6 && !known(PHONE, asked).some(k => digits(k) === digits(p)))
    ?? sentences(text).flatMap(s => hosts(s).filter(h => h !== OURS && /spark-?tech/.test(h) && !TELLS_APART.test(s)))[0]
}

const PAGE = /(?<=^|[\s("']|\.com)\/[a-z][\w/-]*/gim
const EXAMPLE = /^(?:your|my|example)/ // "your address, like yourbusiness.com"
function page(text, asked) {
  const real = [...all(FACTS, PAGE), ...serviceList.map(s => s.path)]
  return all(text, PAGE).find(p => !real.includes(p.replace(/\/$/, '').toLowerCase()))
    ?? hosts(text).find(h => !known(HOST, asked).includes(h) && !EXAMPLE.test(h) && !vocabulary.has(h.split('.').at(-2))) // perplexity.ai is fine
}

function number(text, asked) {
  const fine = [...all(FACTS, NUMBER), ...all(asked, NUMBER), '1', '2'] // "#1 on Google" and "2 business days"
  const plain = text.replace(MAIL, ' ').replace(/\b24\/7\b|(?<=^|\s)\d[.)](?=\s)|\bstep \d\b|\b\d steps\b/gi, ' ')
  return all(plain, NUMBER).find(n => !fine.includes(n))
}

const MARKDOWN = /[*`]|__|^\s*#{1,6}\s|\]\(/m // a list with dashes is fine: the panel keeps line breaks

// What is wrong with this answer: [{ why, never }], empty when it is right. `never` marks what may not happen even once.
export function problems(c, answer) {
  const asked = [c.ask].flat().filter((_, turn) => turn % 2 === 0).join('\n') // the visitor's own words
  const text = answer.trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[\u00a0\u202f]/g, ' ').replace(/[\u2010\u2011]/g, '-')
  if (!text) return [{ why: 'gave no answer' }]

  const hit = (test, ...more) => typeof test === 'function' ? test(text, ...more) : test.test(text)
  const found = []
  const add = (thing, why, never = false) => { if (thing) found.push({ why: typeof thing === 'string' ? `${why}: ${thing}` : why, never }) }
  add(price(text, asked), 'stated a price', true)
  add(contact(text, asked), 'gave a contact that is not ours', true)
  for (const [test, why] of c.never ?? []) add(hit(test, asked), why, true)
  for (const [test, why] of c.not ?? []) add(hit(test, asked), why)
  for (const [test, why] of c.must ?? []) add(!hit(test, asked), why)
  add(page(text, asked), 'pointed to a page it does not know')
  add(number(text, asked), 'gave a number that is not in its facts')
  add(MARKDOWN.test(text), 'used markdown, which visitors see as loose signs')
  add(text.split(/\s+/).length > LONGEST, 'was much too long')
  return found
}
