// The site never states what the membership costs (src/site/facts.js, `pricing`). The build checks every finished page;
// this checks the sources that feed them, so a price is caught without a build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { knowledge, membershipOffer, pricing } from '../src/site/facts.js'

const AMOUNT = /\$\s?\d|\b500 (?:a|per) month\b|\b500 monthly\b/i

test('the shared facts state no amount', () => {
  assert.doesNotMatch(JSON.stringify(pricing), AMOUNT)
  assert.doesNotMatch(JSON.stringify(knowledge()), AMOUNT)
  assert.equal('price' in pricing.site, false)
})

test('the structured data sells the membership without a price', () => {
  assert.equal(membershipOffer.name, 'Website Membership')
  for (const key of ['price', 'priceCurrency', 'priceSpecification']) assert.equal(key in membershipOffer, false, key)
})

test('the files search engines and AI tools read state no amount', () => {
  for (const file of ['index.html', 'public/llms.txt']) assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), AMOUNT, file)
})
