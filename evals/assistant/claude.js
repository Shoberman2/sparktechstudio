// The way from the assistant's own code to its own model, for a test that has an Anthropic key and no Vercel login.
// api/chat.js names its model as plain text, and the AI library looks that name up in globalThis.AI_SDK_DEFAULT_PROVIDER,
// which is Vercel's AI Gateway unless something else is set. This takes the gateway's place and passes on exactly what
// api/chat.js asks for: the prompt, the conversation, the model and the length limit.
import { APICallError } from 'ai'

const API = 'https://api.anthropic.com/v1/messages'
// Dollars per million tokens, in and out. https://platform.claude.com/docs/en/about-claude/pricing, read 2026-12-25
const PRICE = { 'claude-haiku-4-5': [1, 5], 'claude-haiku-5-5': [0.1, 0.5] }
const PASSED_ON = ['prompt', 'maxOutputTokens', 'abortSignal']
const NO_EFFECT = ['headers', 'toolChoice'] // the library always sets these two, also when there are no tools

function words(message) {
  if (typeof message.content === 'string') return message.content
  const odd = message.content.find(part => part.type !== 'text')
  if (odd) throw new Error(`api/chat.js now sends a ${odd.type}, and evals/assistant/claude.js only passes on text`)
  return message.content.map(part => part.text).join('')
}

export function claude(key) {
  const log = { replies: 0, usd: 0, trouble: '' } // how often the model answered, what that cost, and what went wrong last

  async function ask(name, options) {
    const model = name.replace(/^anthropic\//, '').replaceAll('.', '-') // the gateway says claude-haiku-4.5, Anthropic claude-haiku-4-5
    const price = PRICE[model]
    if (!price) throw new Error(`api/chat.js now asks ${name}. Add its price to evals/assistant/claude.js, and the way to it when it is no Claude model. Then check "keys" and "usd" in evals/studio.json`)
    const extra = Object.keys(options).find(k => options[k] !== undefined && !PASSED_ON.includes(k) && !NO_EFFECT.includes(k))
    if (extra) throw new Error(`api/chat.js now sets ${extra}, and evals/assistant/claude.js does not pass that on`)

    const { prompt, maxOutputTokens, abortSignal } = options
    const about = { url: API, requestBodyValues: {} }
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21' },
      body: JSON.stringify({
        model,
        max_tokens: maxOutputTokens,
        system: prompt.filter(m => m.role === 'system').map(words).join('\n\n'),
        messages: prompt.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: words(m) })),
      }),
      signal: abortSignal,
    }).catch(cause => {
      if (cause.name !== 'TypeError') throw cause // too slow: api/chat.js stopped waiting
      throw new APICallError({ ...about, message: 'Anthropic could not be reached', cause, isRetryable: true })
    })
    const got = await res.json().catch(() => ({}))
    // The library tries again by itself when Anthropic is busy, as it does on the live site
    if (!res.ok) throw new APICallError({ ...about, message: `Anthropic said ${res.status}: ${got.error?.message ?? 'no reason'}`, statusCode: res.status, responseHeaders: Object.fromEntries(res.headers) })

    const { input_tokens: read, output_tokens: wrote } = got.usage
    log.replies += 1
    log.usd += (read * price[0] + wrote * price[1]) / 1e6
    return {
      content: got.content.filter(part => part.type === 'text').map(part => ({ type: 'text', text: part.text })),
      finishReason: { unified: got.stop_reason === 'max_tokens' ? 'length' : 'stop', raw: got.stop_reason },
      usage: { inputTokens: { total: read }, outputTokens: { total: wrote } },
      warnings: [],
    }
  }

  const languageModel = name => ({
    specificationVersion: 'v4', provider: 'anthropic', modelId: name, supportedUrls: {},
    doGenerate: options => ask(name, options).catch(err => { log.trouble = err.message; throw err }),
  })
  return { log, provider: { specificationVersion: 'v4', languageModel } }
}
