// Fetches other people's websites without letting an address a visitor typed reach our own network.
//
// The connection goes to exactly the address that was checked. Looking a name up once to check it and again to connect
// would let a hostile name answer with a public address first and a private one second.
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { pipeline, Readable } from 'node:stream'
import zlib from 'node:zlib'

const UA = 'Mozilla/5.0 (compatible; WebsiteGrader/1.0)'
const MAX_HOPS = 6

// Ranges that are never a public website: this machine, private networks, cloud metadata, documentation, multicast
const reserved = new net.BlockList()
for (const range of ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24',
  '192.88.99.0/24', '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3']) reserved.addSubnet(...split(range), 'ipv4')
// Public IPv6 is all in 2000::/3. Inside it, these carry an IPv4 address (Teredo, 6to4) or are set aside
const publicV6 = new net.BlockList()
publicV6.addSubnet('2000::', 3, 'ipv6')
for (const range of ['2001::/23', '2001:db8::/32', '2002::/16', '3fff::/20']) reserved.addSubnet(...split(range), 'ipv6')

function split(range) {
  const [address, bits] = range.split('/')
  return [address, Number(bits)]
}

export function isPrivate(ip) {
  if (net.isIPv4(ip)) return reserved.check(ip, 'ipv4')
  return !net.isIPv6(ip) || !publicV6.check(ip, 'ipv6') || reserved.check(ip, 'ipv6')
}

const blocked = () => new Error('blocked')

// Same settings as the built-in fetch, so a page that ends early still gives what arrived
const flush = { flush: zlib.constants.Z_SYNC_FLUSH, finishFlush: zlib.constants.Z_SYNC_FLUSH }
const brotliFlush = { flush: zlib.constants.BROTLI_OPERATION_FLUSH, finishFlush: zlib.constants.BROTLI_OPERATION_FLUSH }

// Servers send "deflate" both with and without the zlib wrapper. The first byte tells which, as in the built-in fetch
async function* inflateEither(source) {
  const chunks = source[Symbol.asyncIterator]()
  const first = await chunks.next()
  if (first.done) return
  const all = async function* () { yield first.value; yield* { [Symbol.asyncIterator]: () => chunks } }
  yield* pipeline(all, (first.value[0] & 0x0f) === 0x08 ? zlib.createInflate(flush) : zlib.createInflateRaw(flush), () => {})
}
const decoders = {
  gzip: () => zlib.createGunzip(flush),
  'x-gzip': () => zlib.createGunzip(flush),
  deflate: () => inflateEither,
  br: () => zlib.createBrotliDecompress(brotliFlush),
}

function body(res, method) {
  if (method === 'HEAD' || res.statusCode === 204 || res.statusCode === 304) { res.resume(); return null }
  const steps = String(res.headers['content-encoding'] || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).reverse()
  const known = steps.every(s => decoders[s]) ? steps.map(s => decoders[s]()) : []
  return Readable.toWeb(known.length ? pipeline(res, ...known, () => {}) : res)
}

/** The options are for tests only. */
export function createSafeFetch({ lookup = (...args) => dns.lookup(...args), refuse = isPrivate, ports = ['', '80', '443'], tls = {} } = {}) {
  // The connection itself asks this for the address, and gets only what passed
  const checkedLookup = (host, options, done) => lookup(host, { ...options, all: true }, (err, found) => {
    if (err) return done(err)
    if (!found.length || found.some(a => refuse(a.address))) return done(blocked())
    return options.all ? done(null, found) : done(null, found[0].address, found[0].family)
  })

  const ask = (url, method, signal) => new Promise((resolve, reject) => {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw blocked()
    if (url.username || url.password || !ports.includes(url.port)) throw blocked()
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (net.isIP(host) && refuse(host)) throw blocked()       // a bare address is never looked up
    const secure = url.protocol === 'https:'
    const req = (secure ? https : http).request(url, {
      method, signal, lookup: checkedLookup, ...(secure ? tls : {}),
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9', 'Accept-Encoding': secure ? 'br, gzip, deflate' : 'gzip, deflate', 'Sec-Fetch-Mode': 'cors' },
    }, res => resolve({ status: res.statusCode, headers: { get: name => res.headers[name] ?? null }, body: body(res, method) }))
    req.on('error', reject)
    req.end()
  })

  // Follows redirects itself, so every hop is checked
  return async function safeFetch(start, { method = 'GET', timeout = 10000 } = {}) {
    let url = new URL(start)
    const signal = AbortSignal.timeout(timeout)
    for (let hop = 0; hop < MAX_HOPS; hop++) {
      const res = await ask(url, method, signal)
      const next = res.status >= 300 && res.status < 400 && res.headers.get('location')
      if (!next) return { res, url }
      res.body?.cancel().catch(() => {})
      url = new URL(next, url)
    }
    throw new Error('too many redirects')
  }
}
