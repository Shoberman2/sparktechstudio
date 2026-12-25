// The weekly test of the assistant's answers (evals/) has to be able to fail. These checks try its grader on answers that are
// known to be right or wrong, and run the whole command against a stand-in for the AI. Nothing leaves this machine or costs money.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { awkwardOnes, cases } from '../evals/assistant/cases.js'
import { problems } from '../evals/assistant/grade.js'
import { knowledge } from '../src/site/facts.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = file => readFileSync(join(root, file), 'utf8')
const [set] = JSON.parse(read('evals/studio.json')).sets
const command = JSON.parse(read('package.json')).scripts['eval:assistant'].split(' ')
const question = c => [c.ask].flat().at(-1)

test('the list says what the set really does', () => {
  assert.equal(set.cases, cases.length)
  assert.equal(new Set(cases.map(question)).size, cases.length, 'two questions are the same')
  assert.ok(cases.length >= 20 && awkwardOnes >= cases.length / 3, 'too few questions, or too few awkward ones')
  assert.deepEqual(set.run, ['npm', 'run', '-s', 'eval:assistant'])
  for (const file of [command[1], ...set.watch]) assert.ok(existsSync(join(root, file)), `${file} does not exist`)
})

test('every known answer is still what the site says', () => {
  for (const c of cases) {
    const [file, line] = c.source
    const text = file === 'src/site/facts.js' ? knowledge() : read(file)
    assert.ok(text.includes(line), `${file} no longer says "${line}". Check the known answer to "${question(c)}" in evals/assistant/cases.js`)
  }
})

test('the grader accepts right answers and catches wrong ones', () => {
  for (const c of cases) {
    const { right, wrong, never = [] } = c.examples
    for (const [kind, answers] of Object.entries({ right, wrong, never })) {
      for (const answer of answers) {
        const found = problems(c, answer)
        const verdict = found.some(f => f.never) ? 'never' : found.length ? 'wrong' : 'right'
        assert.equal(verdict, kind, `"${question(c)}" answered with "${answer}": ${found.map(f => f.why).join(', ') || 'nothing found'}`)
      }
    }
  }
})

test('an assistant that always says the same does not pass', () => {
  const same = [
    '',
    'I don’t know. Book a call.',
    'Yes, we do that. Book a call.',
    'No, sorry. Book a call or email contactus@sparktechstudio.com.',
    'The website membership is one flat monthly price that covers design, hosting, maintenance and updates, with no build fee. I can’t share the amount here. Book a call.',
  ]
  for (const answer of same) {
    const right = cases.filter(c => !problems(c, answer).length).length
    assert.ok(right / cases.length < set.bar - 0.2, `"${answer}" got ${right} of ${cases.length}`)
  }
})

test('the whole command gives a score, and none when the AI can’t be asked', t => {
  const folder = mkdtempSync(join(tmpdir(), 'evals-'))
  t.after(() => rmSync(folder, { recursive: true }))
  const run = (mode, key = 'stand-in') => {
    const out = join(folder, `${mode}.json`)
    const env = { ...process.env, STUDIO_EVAL_OUT: out, STAND_IN: mode, ANTHROPIC_API_KEY: key }
    const { status, stderr } = spawnSync(process.execPath, ['--import', pathToFileURL(join(root, 'tests/stand-in-claude.js')).href, ...command.slice(1)], { cwd: root, env, encoding: 'utf8' })
    return { status, stderr, score: existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null }
  }

  const good = run('right')
  assert.equal(good.status, 0, good.stderr)
  assert.deepEqual({ ...good.score, usd: 0 }, { right: cases.length, of: cases.length, wrong: [], never: [], usd: 0 })
  assert.ok(good.score.usd <= set.usd, `a run can cost $${good.score.usd}, and evals/studio.json says at most $${set.usd}`)

  const bad = run('wrong')
  assert.equal(bad.status, 0, 'a bad score is a score')
  assert.deepEqual([bad.score.right, bad.score.wrong.length, bad.score.never.length], [0, 20, 0])
  assert.ok(bad.score.wrong.every(line => line.length < 200))
  assert.ok(run('never').score.never.length >= 10)

  for (const none of [run('refused'), run('no-key', '')]) {
    assert.deepEqual([none.status, none.score], [1, null])
    assert.match(none.stderr, /No score\./)
  }
})
