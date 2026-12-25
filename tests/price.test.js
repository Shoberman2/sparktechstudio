// The site never states what the membership costs (src/site/facts.js, `pricing`). The build checks every finished page;
// this checks the sources that feed them, so a price is caught without a build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { priceInPage, priceInScript } from '../scripts/no-price.mjs'
import { knowledge, membershipOffer, pricing } from '../src/site/facts.js'

test('the shared facts state no amount', () => {
  assert.equal(priceInPage(JSON.stringify(pricing)), null)
  assert.equal(priceInPage(JSON.stringify(knowledge())), null)
  assert.equal('price' in pricing.site, false)
})

test('the structured data sells the membership without a price', () => {
  assert.equal(membershipOffer.name, 'Website Membership')
  for (const key of ['price', 'priceCurrency', 'priceSpecification']) assert.equal(key in membershipOffer, false, key)
})

test('the files search engines and AI tools read state no amount', () => {
  for (const file of ['index.html', 'public/llms.txt']) assert.equal(priceInPage(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')), null, file)
})

test('the build check catches a price however it is written, and nothing else', () => {
  const page = ['$500', 'only $ 2,500 to start', 'USD 500', 'US$500', '500 dollars a month', '500 a month', '500/mo', '500 per month', 'the 500 monthly membership', 'the 500 monthly website membership', '500 monthly.', '<p>500 monthly</p>', 'a 500-a-month membership', 'a 500 monthly website subscription', '<p>Only 500 monthly</p><p>Design included</p>', '<p>Only <strong>500</strong> monthly.</p>', '<meta content="Websites, 500 monthly.">', '&#36;500', '<b>$</b><span>500</span>', '{"@type":"Offer","price":500}', '{"price": "500.00"}', '{"minPrice":1200}']
  for (const s of page) assert.ok(priceInPage(s), `missed in a page: ${s}`)
  const script = ['x="$500 a month"', 'x="$2,500"', 'x="USD 500"', 'x="500 dollars a month"', '{price:500}', '{"price":"500"}']
  for (const s of script) assert.ok(priceInScript(s), `missed in a script: ${s}`)
  const fine = ['500 monthly visits', '500 monthly website visits', '500 monthly <em>visits</em>', '<p>500 monthly visits</p>', 'One flat monthly price', '{"price":0,"priceCurrency":"USD"}', 'price_seen', '12 calls every ten minutes', 'a score out of 100', 'width="2000"', 'open at 7am', '© 2026 SparkTech Studios, Inc.']
  for (const s of fine) assert.equal(priceInPage(s), null, `false alarm in a page: ${s}`)
  assert.equal(priceInScript('"a".replace(/(x)/,"$1")'), null)
})
