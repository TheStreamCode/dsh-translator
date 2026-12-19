import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'

const mod = await import('../index.js')
assert.deepEqual(mod.inject, ['llm', 'agentDefaultModel', 'webServer'])

const routes = new Map()
const disposers = []
const prepareCalls = []
let lastStreamOptions = null

const ctx = {
  logger: { warn() {} },
  webServer: {
    register(route) {
      assert.equal(routes.has(route.path), false)
      routes.set(route.path, route)
      return () => routes.delete(route.path)
    },
  },
  effect(fn) {
    const dispose = fn()
    disposers.push(dispose)
    return dispose
  },
  agentDefaultModel: {
    currentSelection: () => ({ provider: 'opencode-go', model: 'deepseek-v4.1-flash', reasoningEffort: 'max' }),
  },
  llm: {
    async prepareCall(config, signal, configure) {
      prepareCalls.push(config)
      assert(signal instanceof AbortSignal)
      const controls = configure(
        { reasoningEffort: 'max', maxTokens: 2048 },
        { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }, { id: 'max' }] } },
      )
      return {
        config: { ...config, ...controls },
        async *stream(options) {
          lastStreamOptions = options
          const text = options.messages[0].content[0].text
          if (text.includes('THROW')) throw Object.assign(new Error('boom'), { code: 'TEST_FAIL' })
          if (text.includes('FAIL')) {
            yield { type: 'text-delta', index: 0, text: 'par' }
            yield { type: 'finish', reason: { kind: 'error', failure: { message: 'bad', code: 'UPSTREAM' } } }
            return
          }
          if (text.includes('EMPTY')) {
            yield { type: 'finish', reason: { kind: 'stop' } }
            return
          }
          if (text.includes('SLOW')) {
            yield { type: 'text-delta', index: 0, text: 'partial' }
            await new Promise((resolve) => options.signal.addEventListener('abort', resolve, { once: true }))
            yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'aborted', code: 'ABORTED' } } }
            return
          }
          for (const part of ['Ciao', ' mondo']) {
            options.signal.throwIfAborted()
            yield { type: 'text-delta', index: 0, text: part }
          }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      }
    },
  },
}
mod.apply(ctx, { maxHistory: 2, maxTextChars: 100 })
assert.equal(routes.size, 3)
assert.ok(routes.has('/api/dsh-translator/languages'))

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const route = routes.get(url.pathname)
  if (!route) {
    res.writeHead(404)
    res.end('missing')
    return
  }
  const peer = req.headers['x-test-principal'] === 'guest'
    ? { principal: { kind: 'guest' } }
    : { principal: { kind: 'owner' } }
  Promise.resolve(route.handler(req, res, peer)).catch((error) => {
    res.writeHead(500)
    res.end(String(error))
  })
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = `http://127.0.0.1:${server.address().port}/api/dsh-translator`

async function readEvents(response) {
  const text = await response.text()
  return text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
}

let res = await fetch(`${base}/history`)
assert.equal(res.status, 200)
assert.deepEqual(await res.json(), { ok: true, maxHistory: 2, history: [] })

res = await fetch(`${base}/languages`, { headers: { 'x-test-principal': 'guest' } })
assert.equal(res.status, 403)
assert.equal((await res.json()).error, 'owner-only')
res = await fetch(`${base}/history`, { headers: { 'x-test-principal': 'guest' } })
assert.equal(res.status, 403)
res = await fetch(`${base}/translate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-test-principal': 'guest' },
  body: JSON.stringify({ text: 'Hello' }),
})
assert.equal(res.status, 403)
assert.equal(prepareCalls.length, 0, 'a non-owner cannot consume the model route')

res = await fetch(`${base}/languages`)
assert.equal(res.status, 200)
const catalog = await res.json()
assert.equal(catalog.ok, true)
assert.deepEqual(catalog.defaults, { from: 'zh', to: 'en' })
assert.equal(catalog.languages.length, 187, 'catalog covers every ISO 639-1 language and common extras')
assert.equal(catalog.languages.find((language) => language.code === 'zh')?.name, 'Chinese')
assert.equal(catalog.languages.find((language) => language.code === 'en')?.name, 'English')
assert.equal(catalog.languages.find((language) => language.code === 'tl')?.name, 'Tagalog')
assert.equal(catalog.languages.find((language) => language.code === 'fil')?.name, 'Filipino')
assert.equal(catalog.languages.find((language) => language.code === 'yue')?.name, 'Cantonese')
assert.equal(new Set(catalog.languages.map((language) => language.code)).size, catalog.languages.length)
res = await fetch(`${base}/languages`, { method: 'POST' })
assert.equal(res.status, 405)

for (const body of [
  { text: 'Hello', from: 'xx', to: 'en' },
  { text: 'Hello', from: 'zh', to: 'xx' },
  { text: 'Hello', from: 'en', to: 'en' },
]) {
  res = await fetch(`${base}/translate`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  assert.equal(res.status, 400)
}
assert.equal(prepareCalls.length, 0, 'invalid language pairs never reach the model')

res = await fetch(`${base}/translate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ text: 'Hello' }),
})
assert.equal(res.status, 200)
assert.match(res.headers.get('content-type'), /application\/x-ndjson/)
let events = await readEvents(res)
assert.deepEqual(events.slice(0, 2), [{ type: 'delta', text: 'Ciao' }, { type: 'delta', text: ' mondo' }])
assert.equal(events[2].type, 'done')
assert.equal(events[2].exchange.translation, 'Ciao mondo')
assert.equal(events[2].exchange.source, 'Hello')
assert.equal(events[2].exchange.from, 'zh')
assert.equal(events[2].exchange.to, 'en')
assert.equal(events[2].maxHistory, 2)
assert.equal(prepareCalls[0].provider, 'opencode-go')
assert.equal(prepareCalls[0].model, 'deepseek-v4.1-flash')
assert.equal(lastStreamOptions.reasoningEffort, 'low')
assert.equal(lastStreamOptions.provider, 'opencode-go')
assert.equal(lastStreamOptions.messages.length, 1)
assert.equal(lastStreamOptions.messages[0].role, 'user')
assert.match(lastStreamOptions.system, /translating from Chinese \(zh\) into English \(en\)/)
assert.match(lastStreamOptions.system, /For every user message, translate the whole text into English\./)
assert.match(lastStreamOptions.system, /Return the translation only/)
assert.equal(lastStreamOptions.tools, undefined)
assert.equal(typeof lastStreamOptions.sessionId, 'string')

res = await fetch(`${base}/history`)
let hist = await res.json()
assert.equal(hist.history.length, 1)
const firstId = hist.history[0].id
assert.equal(hist.history[0].from, 'zh')
assert.equal(hist.history[0].to, 'en')

res = await fetch(`${base}/translate`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ text: 'Buongiorno', from: 'it', to: 'ja' }),
})
assert.equal(res.status, 200)
events = await readEvents(res)
assert.equal(events.at(-1).type, 'done')
assert.equal(events.at(-1).exchange.from, 'it')
assert.equal(events.at(-1).exchange.to, 'ja')
assert.match(lastStreamOptions.system, /translating from Italian \(it\) into Japanese \(ja\)/)
assert.match(lastStreamOptions.system, /no label such as "Japanese:"/)
assert.equal(lastStreamOptions.messages[0].content[0].text, 'Buongiorno')

for (const text of ['Second', 'Third']) {
  res = await fetch(`${base}/translate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  events = await readEvents(res)
  assert.equal(events.at(-1).type, 'done')
}
res = await fetch(`${base}/history`)
hist = await res.json()
assert.equal(hist.history.length, 2)
assert.deepEqual(hist.history.map((e) => e.source), ['Second', 'Third'])
assert(!hist.history.some((e) => e.id === firstId))

res = await fetch(`${base}/translate`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: '   ' }),
})
assert.equal(res.status, 400)
assert.equal((await res.json()).error, 'empty-text')
res = await fetch(`${base}/translate`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'x'.repeat(101) }),
})
assert.equal(res.status, 413)
assert.equal((await res.json()).error, 'text-too-long')
res = await fetch(`${base}/translate`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad',
})
assert.equal(res.status, 400)
res = await fetch(`${base}/translate`, { method: 'GET' })
assert.equal(res.status, 405)
res = await fetch(`${base}/history`, { method: 'PUT' })
assert.equal(res.status, 405)

const historyBefore = hist.history.length
for (const text of ['FAIL', 'THROW', 'EMPTY']) {
  res = await fetch(`${base}/translate`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }),
  })
  events = await readEvents(res)
  assert.equal(events.at(-1).type, 'error', `error event expected for ${text}`)
  assert.equal(events.some((e) => e.type === 'done'), false)
}
res = await fetch(`${base}/history`)
assert.equal((await res.json()).history.length, historyBefore)

const controller = new AbortController()
const slowResponse = await fetch(`${base}/translate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ text: 'SLOW' }),
  signal: controller.signal,
})
const reader = slowResponse.body.getReader()
const first = await reader.read()
assert.match(new TextDecoder().decode(first.value), /partial/)
controller.abort()
await new Promise((resolve) => setTimeout(resolve, 150))
res = await fetch(`${base}/history`)
assert.equal((await res.json()).history.length, historyBefore)

res = await fetch(`${base}/history`, { method: 'DELETE' })
assert.equal(res.status, 200)
res = await fetch(`${base}/history`)
assert.deepEqual((await res.json()).history, [])

for (const dispose of disposers) dispose()
assert.equal(routes.size, 0)
server.close()
console.log('translator host test: all assertions passed')
