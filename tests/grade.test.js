// What a visitor gets back from the grader. Nothing here leaves this machine.
import assert from 'node:assert/strict'
import dns from 'node:dns'
import { mock, test } from 'node:test'
import handler from '../api/grade.js'

function ask(query, method = 'GET') {
  return new Promise(resolve => {
    let status = 200
    const res = { setHeader() {}, status(code) { status = code; return res }, json(body) { resolve({ status, body }) } }
    handler({ method, headers: { 'x-forwarded-for': `test-${Math.random()}` }, query }, res)
  })
}

test('refuses what is not a public website, in words a visitor understands', async t => {
  t.mock.method(console, 'error', () => {})
  assert.equal((await ask({ url: 'example.com' }, 'POST')).status, 405)
  assert.equal((await ask({ url: '' })).status, 400)
  assert.equal((await ask({ url: 'localhost' })).status, 400)
  assert.deepEqual(await ask({ url: '169.254.169.254' }), { status: 400, body: { ok: false, error: 'We can only grade public websites.' } })
})

test('a name that points inside is refused, and one that does not exist is reported as unreachable', async t => {
  t.mock.method(console, 'error', () => {})
  const lookup = mock.method(dns, 'lookup', (host, _options, done) => host === 'inside.example'
    ? done(null, [{ address: '10.0.0.1', family: 4 }])
    : done(Object.assign(new Error('getaddrinfo ENOTFOUND'), { code: 'ENOTFOUND' })))
  t.after(() => lookup.mock.restore())
  assert.equal((await ask({ url: 'inside.example' })).body.error, 'We can only grade public websites.')
  const gone = await ask({ url: 'gone.example' })
  assert.equal(gone.status, 422)
  assert.match(gone.body.error, /could not reach that site/)
})

test('a failed grade never writes the address to the logs', async t => {
  const lines = []
  t.mock.method(console, 'error', (...args) => lines.push(args.join(' ')))
  const lookup = mock.method(dns, 'lookup', (host, _options, done) => done(Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), { code: 'ENOTFOUND' })))
  t.after(() => lookup.mock.restore())
  await ask({ url: 'https://quiet-shop.example/orders?id=5' })
  assert.equal(lines.length, 1)
  assert.doesNotMatch(lines[0], /quiet-shop|orders|id=5/)
})
