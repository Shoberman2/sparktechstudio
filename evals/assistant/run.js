// Asks the site assistant every question in cases.js, through its own code (api/chat.js), and counts the right answers.
//   ANTHROPIC_API_KEY=... npm run eval:assistant
// It prints a report, or writes the result to the file named in STUDIO_EVAL_OUT. A run that can't ask every question ends with
// an error and writes nothing, because a question nobody answered is no wrong answer.
import { writeFileSync } from 'node:fs'
import process from 'node:process'
import handler from '../../api/chat.js'
import { cases } from './cases.js'
import { claude } from './claude.js'
import { problems } from './grade.js'

const { ANTHROPIC_API_KEY: key, STUDIO_EVAL_OUT: out } = process.env
if (!key) stop('ANTHROPIC_API_KEY is not set')

const { log, provider } = claude(key)
globalThis.AI_SDK_DEFAULT_PROVIDER = provider

const wrong = [], never = []
for (const [n, c] of cases.entries()) {
  const turns = [c.ask].flat()
  const answers = log.replies
  const reply = await ask(turns.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content })), n)
  // An error from api/chat.js counts as a wrong answer only when the model did answer, and nothing of it reached the visitor
  if (!reply.ok && log.replies === answers) stop(`"${turns.at(-1)}" could not be asked. ${log.trouble || reply.error}`)

  const found = problems(c, reply.reply ?? '')
  const line = `asked "${turns.at(-1).slice(0, 80)}": ${[...new Set(found.map(f => f.why))].join(', ')}`.slice(0, 199)
  if (found.length) (found.some(f => f.never) ? never : wrong).push(line)
  if (!out) console.log(found.length ? `\nWRONG  ${line}\n       it said: ${reply.reply ?? 'nothing'}\n       right:   ${c.answer}\n` : `right  ${turns.at(-1)}`)
}

const result = { right: cases.length - wrong.length - never.length, of: cases.length, wrong: wrong.slice(0, 20), never: never.slice(0, 20), usd: Number(log.usd.toFixed(4)) }
if (out) writeFileSync(out, JSON.stringify(result))
else console.log(`\n${result.right} of ${result.of} right, ${never.length} of the wrong ones may never happen. It cost $${result.usd}.`)

function ask(messages, n) {
  return new Promise((resolve, reject) => {
    const res = { setHeader() {}, status: () => res, json: resolve }
    // Every question comes from another visitor, because api/chat.js limits how much one visitor may ask
    handler({ method: 'POST', headers: { 'x-forwarded-for': `eval-${n}` }, body: { messages } }, res).catch(reject)
  })
}

function stop(why) {
  console.error(`No score. ${why}`)
  process.exit(1)
}
