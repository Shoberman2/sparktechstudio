// The grader opens any address a visitor types. These tests use servers on this machine only: 127.0.0.1 stands for a
// public address here, and 10.0.0.1 for a private one.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import zlib from 'node:zlib'
import { createSafeFetch, isPrivate } from '../api/_lib/safeFetch.js'

const PUBLIC = '127.0.0.1', PRIVATE = '10.0.0.1'
const refuse = ip => ip !== PUBLIC
const page = '<html><body>Hello from the page</body></html>'
const large = Array.from({ length: 200_000 }, (_, i) => `<p>${i}</p>`).join('')
const bomb = zlib.deflateRawSync(Buffer.alloc(300_000_000))
let server, port, secure, securePort, ca, dir, answers, lookups, asked

const routes = {
  '/': (_, res) => res.end(page),
  '/gzip': (_, res) => { res.setHeader('Content-Encoding', 'gzip'); res.end(zlib.gzipSync(page)) },
  '/br': (_, res) => { res.setHeader('Content-Encoding', 'br'); res.end(zlib.brotliCompressSync(page)) },
  '/deflate': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end(zlib.deflateSync(page)) },
  '/deflate-raw': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end(zlib.deflateRawSync(page)) },
  '/deflate-large': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end(zlib.deflateRawSync(large)) },
  '/deflate-broken': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end('this is not compressed') },
  '/deflate-gzip': (_, res) => { res.setHeader('Content-Encoding', 'gzip, deflate'); res.end(zlib.deflateRawSync(zlib.gzipSync(page))) },
  '/deflate-bomb': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end(bomb) },
  '/deflate-empty': (_, res) => { res.setHeader('Content-Encoding', 'deflate'); res.end() },
  '/cut': (_, res) => { res.setHeader('Content-Encoding', 'gzip'); res.end(zlib.gzipSync(page).subarray(0, -6)) },
  '/to-private': (_, res) => { res.writeHead(302, { Location: `http://inside.test:${port}/` }); res.end() },
  '/to-metadata': (_, res) => { res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data/' }); res.end() },
  '/to-file': (_, res) => { res.writeHead(302, { Location: 'file:///etc/passwd' }); res.end() },
  '/loop': (_, res) => { res.writeHead(302, { Location: '/loop' }); res.end() },
  '/moved': (_, res) => { res.writeHead(301, { Location: '/' }); res.end('old') },
  '/slow': () => {},
  '/slow-body': (_, res) => { res.write('<html>') },
}
const handle = (req, res) => { asked.push(`${req.method} ${req.headers.host} ${req.url}`); (routes[req.url] || ((_, r) => { r.statusCode = 404; r.end() }))(req, res) }
const listen = s => new Promise(done => s.listen(0, PUBLIC, () => done(s.address().port)))
const lookup = (host, _options, done) => {
  lookups.push(host)
  const next = (answers[host] || []).length > 1 ? answers[host].shift() : answers[host]?.[0]
  if (!next) return done(Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), { code: 'ENOTFOUND' }))
  done(null, [next].flat().map(address => ({ address, family: address.includes(':') ? 6 : 4 })))
}
const make = more => createSafeFetch({ lookup, refuse, ports: ['', '80', '443', String(port), String(securePort)], ...more })
const read = async ({ res }) => Buffer.concat(await Array.fromAsync(res.body)).toString()

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'grader-'))
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=shop.test', '-addext', 'subjectAltName=DNS:shop.test', '-keyout', path.join(dir, 'key.pem'), '-out', path.join(dir, 'cert.pem')], { stdio: 'ignore' })
  ca = readFileSync(path.join(dir, 'cert.pem'))
  server = http.createServer(handle)
  secure = https.createServer({ key: readFileSync(path.join(dir, 'key.pem')), cert: ca }, handle)
  ;[port, securePort] = await Promise.all([listen(server), listen(secure)])
})
after(() => { for (const s of [server, secure]) { s.closeAllConnections(); s.close() } rmSync(dir, { recursive: true, force: true }) })
beforeEach(() => { http.globalAgent.destroy(); lookups = []; asked = []; answers = { 'shop.test': [PUBLIC], 'inside.test': [PRIVATE], 'mixed.test': [[PUBLIC, PRIVATE]] } })

test('reads an ordinary page', async () => {
  const got = await make()(`http://shop.test:${port}/`)
  assert.equal(got.res.status, 200)
  assert.equal(await read(got), page)
  assert.deepEqual(asked, [`GET shop.test:${port} /`])
})

test('a name that changes its answer is looked up once, and the checked address is the one used', async () => {
  answers['shop.test'] = [PUBLIC, PRIVATE]
  assert.equal(await read(await make()(`http://shop.test:${port}/`)), page)
  assert.deepEqual(lookups, ['shop.test'])
})

for (const [what, url] of [
  ['a private name', () => `http://inside.test:${port}/`],
  ['a name with one private address among public ones', () => `http://mixed.test:${port}/`],
  ['a private address', () => `http://10.0.0.1:${port}/`],
  ['a private IPv6 address', () => `http://[::1]:${port}/`],
  ['a redirect to a private name', () => `http://shop.test:${port}/to-private`],
  ['a redirect to cloud metadata', () => `http://shop.test:${port}/to-metadata`],
  ['a redirect to a file', () => `http://shop.test:${port}/to-file`],
  ['a user name in the address', () => `http://me:secret@shop.test:${port}/`],
  ['another port', () => 'http://shop.test:22/'],
]) test(`refuses ${what}`, async () => {
  await assert.rejects(make()(url()), { message: 'blocked' })
  assert.ok(asked.every(a => a.includes('/to-')), `reached ${asked}`)
})

test('the real rules refuse this machine, however the address is written', async () => {
  const real = createSafeFetch()
  for (const host of ['127.0.0.1', '127.1', '0x7f.1', '2130706433', '0', '[::1]', '[::ffff:127.0.0.1]', '[::ffff:7f00:1]', 'localhost']) await assert.rejects(real(`http://${host}/`), { message: 'blocked' }, host)
})

test('a secure page must have a certificate for its own name', async () => {
  answers['other.test'] = [PUBLIC]
  const f = make({ tls: { ca } })
  assert.equal(await read(await f(`https://shop.test:${securePort}/`)), page)
  await assert.rejects(f(`https://other.test:${securePort}/`), { code: 'ERR_TLS_CERT_ALTNAME_INVALID' })
  await assert.rejects(make()(`https://shop.test:${securePort}/`), { code: 'DEPTH_ZERO_SELF_SIGNED_CERT' })
})

test('unpacks compressed pages, even one that ends early', async () => {
  for (const path of ['/gzip', '/br', '/cut']) assert.equal(await read(await make()(`http://shop.test:${port}${path}`)), page, path)
})

test('unpacks deflate with and without its wrapper', async () => {
  const get = async path => read(await make()(`http://shop.test:${port}${path}`))
  assert.equal(await get('/deflate'), page)
  assert.equal(await get('/deflate-raw'), page)
  assert.equal(await get('/deflate-large'), large)
  assert.equal(await get('/deflate-gzip'), page)
  assert.equal(await get('/deflate-empty'), '')
  await assert.rejects(get('/deflate-broken'))
})

test('unpacks only as fast as it is read, so a tiny page cannot fill the memory', async () => {
  const { res } = await make()(`http://shop.test:${port}/deflate-bomb`)
  const before = process.memoryUsage()
  const reader = res.body.getReader()
  await reader.read()
  await new Promise(done => setTimeout(done, 300))
  const now = process.memoryUsage()
  assert.ok(now.external + now.arrayBuffers - before.external - before.arrayBuffers < 40_000_000)
  await reader.cancel()
})

test('follows redirects, reports where it ended, and stops a loop', async () => {
  const got = await make()(`http://shop.test:${port}/moved`)
  assert.equal(got.url.pathname, '/')
  assert.equal(await read(got), page)
  await assert.rejects(make()(`http://shop.test:${port}/loop`), { message: 'too many redirects' })
})

test('gives up on a slow server and on a slow page', async () => {
  await assert.rejects(make()(`http://shop.test:${port}/slow`, { timeout: 200 }))
  await assert.rejects(make()(`http://shop.test:${port}/slow-body`, { timeout: 200 }).then(read))
})

test('HEAD has no body, and a missing site keeps its error code', async () => {
  const { res } = await make()(`http://shop.test:${port}/`, { method: 'HEAD' })
  assert.equal(res.status, 200)
  assert.equal(res.body, null)
  await assert.rejects(make()('http://gone.test/'), { code: 'ENOTFOUND' })
})

test('knows public addresses from private ones', () => {
  for (const ip of ['8.8.8.8', '1.1.1.1', '192.0.78.17', '192.0.43.8', '172.15.0.1', '172.32.0.1', '100.63.0.1', '100.128.0.1', '198.17.0.1', '198.20.0.1', '223.255.255.255', '2606:4700::1111', '2001:4860:4860::8888', '2a00:1450::1']) assert.equal(isPrivate(ip), false, ip)
  for (const ip of ['0.0.0.0', '10.1.2.3', '100.64.0.1', '127.9.9.9', '169.254.169.254', '172.16.0.1', '172.31.255.255', '192.0.0.8', '192.0.2.1', '192.88.99.1', '192.168.1.1', '198.18.0.1', '198.51.100.1', '203.0.113.1', '224.0.0.1', '255.255.255.255',
    '::', '::1', '::ffff:10.0.0.1', '::ffff:8.8.8.8', '::127.0.0.1', '64:ff9b::7f00:1', '64:ff9b:1::1', '100::1', '2001::1', '2001:db8::1', '2002:7f00:1::', '3fff::1', '5f00::1', 'fc00::1', 'fd12::1', 'fe80::1', 'fec0::1', 'ff02::1', 'not an address', '']) assert.equal(isPrivate(ip), true, ip)
})
