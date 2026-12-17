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
assert.equal(routes.size, 2)

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const route = routes.get(url.pathname)
  if (!route) {
    res.writeHead(404)
    res.end('missing')
    return
  }
  Promise.resolve(route.handler(req, res)).catch((error) => {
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
assert.equal(events[2].maxHistory, 2)
assert.equal(prepareCalls[0].provider, 'opencode-go')
assert.equal(prepareCalls[0].model, 'deepseek-v4.1-flash')
assert.equal(lastStreamOptions.reasoningEffort, 'low')
assert.equal(lastStreamOptions.provider, 'opencode-go')
assert.equal(lastStreamOptions.messages.length, 1)
assert.equal(lastStreamOptions.messages[0].role, 'user')
assert.match(lastStreamOptions.system, /bidirectional English-Italian translation engine/)
assert.match(lastStreamOptions.system, /Return the translation only/)
assert.equal(lastStreamOptions.tools, undefined)
assert.equal(typeof lastStreamOptions.sessionId, 'string')

res = await fetch(`${base}/history`)
let hist = await res.json()
assert.equal(hist.history.length, 1)
const firstId = hist.history[0].id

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
