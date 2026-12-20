import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import { test } from 'node:test'

const mod = await import('../index.js')

/** Start one isolated plugin instance with deterministic LLM doubles. */
async function withApp(options, run) {
  const {
    config = {},
    selection = { provider: 'test-provider', model: 'test-model', reasoningEffort: 'max' },
    modelInfo = { reasoning: { efforts: [{ id: 'low' }, { id: 'high' }, { id: 'max' }] } },
    prepareError,
    stream = defaultStream,
  } = options
  const routes = new Map()
  const disposers = []
  const state = { prepareCalls: [], controls: null, streamCalls: [], warnings: [] }
  const ctx = {
    logger: { warn(message) { state.warnings.push(String(message)) } },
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
    agentDefaultModel: { currentSelection: () => selection },
    llm: {
      async prepareCall(preparedConfig, signal, configure) {
        state.prepareCalls.push(preparedConfig)
        assert.ok(signal instanceof AbortSignal)
        if (prepareError !== undefined) throw prepareError
        state.controls = configure({}, modelInfo)
        const prepared = { ...preparedConfig, ...state.controls }
        return {
          config: prepared,
          async *stream(streamOptions) {
            state.streamCalls.push(streamOptions)
            yield* stream(streamOptions)
          },
        }
      },
    },
  }
  mod.apply(ctx, config)
  assert.equal(routes.size, 3)

  const server = http.createServer((req, res) => {
    const route = routes.get(new URL(req.url, 'http://127.0.0.1').pathname)
    if (route === undefined) {
      res.writeHead(404)
      res.end('missing')
      return
    }
    Promise.resolve(route.handler(req, res, { principal: { kind: 'owner' } })).catch((error) => {
      res.destroy(error)
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api/dsh-translator`
  try {
    await run({ base, state })
  } finally {
    for (const dispose of disposers) dispose()
    assert.equal(routes.size, 0)
    server.close()
    await once(server, 'close')
  }
}

async function* defaultStream(options) {
  const text = options.messages[0].content[0].text
  if (text === 'FAIL-AFTER-DELTA') {
    yield { type: 'text-delta', index: 0, text: 'partial' }
    throw Object.assign(new Error(`provider body for ${text} must not be logged`), { code: 'TEST_STREAM_FAILURE' })
  }
  if (text === 'MAX-TOKENS') {
    yield { type: 'text-delta', index: 0, text: 'par' }
    yield { type: 'finish', reason: { kind: 'max-tokens' } }
    return
  }
  if (text === 'ABORTED') {
    yield { type: 'text-delta', index: 0, text: 'par' }
    yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'provider body must not be logged', code: 'UPSTREAM_ABORTED' } } }
    return
  }
  if (text === 'EMPTY-STOP') {
    yield { type: 'text-delta', index: 0, text: '   ' }
    yield { type: 'finish', reason: { kind: 'stop' } }
    return
  }
  if (text === 'NO-FINISH') {
    yield { type: 'text-delta', index: 0, text: 'partial' }
    return
  }
  if (text === 'UPSTREAM-ERROR') {
    yield { type: 'text-delta', index: 0, text: 'partial' }
    yield { type: 'finish', reason: { kind: 'error', failure: { message: 'provider body must not be logged', code: 'UPSTREAM_ERROR' } } }
    return
  }
  yield { type: 'text-delta', index: 0, text: `ok:${text.length}` }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

async function readEvents(response) {
  const text = await response.text()
  return text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
}

async function post(base, body) {
  return fetch(`${base}/translate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('invalid config values fall back to the documented defaults', async () => {
  for (const [value, expected] of [
    [true, 20], [false, 20], [[5], 20], [undefined, 20], [0, 20], [201, 20], [1.5, 20], ['abc', 20],
    ['5', 5], [5, 5], [200, 200],
  ]) {
    await withApp({ config: { maxHistory: value } }, async ({ base }) => {
      const response = await fetch(`${base}/history`)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).maxHistory, expected, `maxHistory=${String(value)}`)
    })
  }
  await withApp({ config: { maxTextChars: [100] } }, async ({ base, state }) => {
    const response = await post(base, { text: 'x'.repeat(101) })
    assert.equal(response.status, 200, 'an array is not a valid numeric limit and must fall back to 20000')
    await readEvents(response)
    assert.equal(state.streamCalls[0].messages[0].content[0].text.length, 101)
  })
})

test('body limit covers JSON escaping at the maximum configured text length', async () => {
  await withApp({ config: { maxTextChars: 200000 } }, async ({ base, state }) => {
    const accepted = '\u0001'.repeat(200000)
    const response = await post(base, { text: accepted })
    assert.equal(response.status, 200, 'the documented 200000-character maximum must fit the request body')
    const events = await readEvents(response)
    assert.equal(events.at(-1).type, 'done')
    assert.equal(state.streamCalls[0].messages[0].content[0].text, accepted)
    assert.equal(events.at(-1).exchange.source.length, 200000)

    const over = await post(base, { text: '\u0001'.repeat(200001) })
    assert.equal(over.status, 413)
    assert.equal((await over.json()).error, 'text-too-long')
  })
})

test('the base body limit still rejects oversized JSON', async () => {
  await withApp({}, async ({ base, state }) => {
    const response = await post(base, { text: 'x'.repeat(1_100_000) })
    assert.equal(response.status, 413)
    assert.equal((await response.json()).error, 'body-too-large')
    assert.equal(state.streamCalls.length, 0)
  })
})

test('finish variants map to terminal error events without recording history', async () => {
  await withApp({}, async ({ base }) => {
    const cases = [
      ['MAX-TOKENS', 'length-limit'],
      ['ABORTED', 'translation-failed'],
      ['EMPTY-STOP', 'empty-output'],
      ['NO-FINISH', 'incomplete'],
      ['FAIL-AFTER-DELTA', 'translation-failed'],
      ['UPSTREAM-ERROR', 'translation-failed'],
    ]
    for (const [text, code] of cases) {
      const response = await post(base, { text })
      assert.equal(response.status, 200, text)
      const events = await readEvents(response)
      assert.equal(events.at(-1).type, 'error', text)
      assert.equal(events.at(-1).code, code, text)
      assert.equal(events.some((event) => event.type === 'done'), false, text)
    }
    assert.deepEqual((await (await fetch(`${base}/history`)).json()).history, [])
  })
})

test('failures log categories only, never source text or provider messages', async () => {
  await withApp({}, async ({ base, state }) => {
    await readEvents(await post(base, { text: 'FAIL-AFTER-DELTA' }))
    await readEvents(await post(base, { text: 'UPSTREAM-ERROR' }))
    assert.ok(state.warnings.length >= 2)
    for (const message of state.warnings) {
      assert.equal(/provider body|FAIL-AFTER-DELTA/.test(message), false, message)
    }
    assert.ok(state.warnings.some((message) => message.includes('TEST_STREAM_FAILURE')))
    assert.ok(state.warnings.some((message) => message.includes('UPSTREAM_ERROR')))
  })
})

test('model preparation failure returns a JSON 502 and never streams', async () => {
  await withApp({ prepareError: Object.assign(new Error('no route'), { code: 'NO_ADAPTER' }) }, async ({ base, state }) => {
    const response = await post(base, { text: 'Hello' })
    assert.equal(response.status, 502)
    assert.match(response.headers.get('content-type'), /application\/json/)
    assert.deepEqual(await response.json(), {
      ok: false,
      error: 'model-unavailable',
      message: 'Translation failed. Check that the active model is available and try again.',
    })
    assert.equal(state.streamCalls.length, 0)
  })
})

test('the lowest advertised reasoning effort is chosen, and models without reasoning keep defaults', async () => {
  await withApp({}, async ({ base, state }) => {
    await readEvents(await post(base, { text: 'Hello' }))
    assert.equal(state.controls.reasoningEffort, 'low')
    assert.deepEqual(state.prepareCalls[0], { provider: 'test-provider', model: 'test-model' })
    assert.equal(state.streamCalls[0].reasoningEffort, 'low')
  })
  await withApp({ modelInfo: {} }, async ({ base, state }) => {
    await readEvents(await post(base, { text: 'Hello' }))
    assert.deepEqual(state.controls, {})
    assert.equal('reasoningEffort' in state.streamCalls[0], false)
  })
})

test('language codes are trimmed and validated with side-specific messages', async () => {
  await withApp({}, async ({ base, state }) => {
    let response = await post(base, { text: 'Buongiorno', from: ' it ', to: ' ja ' })
    assert.equal(response.status, 200)
    await readEvents(response)
    assert.match(state.streamCalls[0].system, /translating from Italian \(it\) into Japanese \(ja\)/)

    response = await post(base, { text: 'Hello', to: 'zz' })
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
      ok: false, error: 'unknown-language', message: 'Choose a target language from the list.', field: 'to',
    })
    response = await post(base, { text: 'Hello', from: 42 })
    assert.deepEqual(await response.json(), {
      ok: false, error: 'unknown-language', message: 'Choose a source language from the list.', field: 'from',
    })
  })
})

test('the exact text limit is accepted and method responses advertise Allow', async () => {
  await withApp({ config: { maxTextChars: 100 } }, async ({ base }) => {
    let response = await post(base, { text: 'x'.repeat(100) })
    assert.equal(response.status, 200)
    await readEvents(response)
    response = await post(base, { text: 'x'.repeat(101) })
    assert.equal(response.status, 413)
    assert.deepEqual(await response.json(), {
      ok: false, error: 'text-too-long', message: 'Text is too long (max 100 characters).', limit: 100,
    })

    response = await fetch(`${base}/languages`, { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET')
    response = await fetch(`${base}/history`, { method: 'PUT' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, DELETE')
    response = await fetch(`${base}/translate`, { method: 'GET' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'POST')
  })
})

test('a clear during streaming prevents the completed exchange from being remembered', async () => {
  let release
  const gate = new Promise((resolve) => { release = resolve })
  async function* stream(options) {
    if (options.messages[0].content[0].text === 'DEFER') {
      yield { type: 'text-delta', index: 0, text: 'partial' }
      await gate
      yield { type: 'finish', reason: { kind: 'stop' } }
      return
    }
    yield { type: 'text-delta', index: 0, text: 'ok' }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  await withApp({ stream }, async ({ base }) => {
    const response = await post(base, { text: 'DEFER' })
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = ''
    while (!text.includes('partial')) {
      const chunk = await reader.read()
      text += decoder.decode(chunk.value, { stream: true })
    }
    await fetch(`${base}/history`, { method: 'DELETE' })
    release()
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      text += decoder.decode(chunk.value, { stream: true })
    }
    const events = text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
    assert.equal(events.at(-1).type, 'done')
    assert.deepEqual((await (await fetch(`${base}/history`)).json()).history, [])
  })
})
