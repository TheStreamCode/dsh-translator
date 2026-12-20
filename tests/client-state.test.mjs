import assert from 'node:assert/strict'
import { test } from 'node:test'

// Minimal persistent hooks runtime for the page component. It is deliberately
// small: only the hooks the client uses are implemented, with per-position
// state and dependency-checked effects. It gives the component tests a tight
// feedback loop without a DOM or new dependency.
let captured = null
const windowListeners = new Map()
let timerId = 0
globalThis.window = {
  __ModuleLoader__: { load(spec) { captured = spec } },
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener(type, fn) {
    if (!windowListeners.has(type)) windowListeners.set(type, new Set())
    windowListeners.get(type).add(fn)
  },
  removeEventListener(type, fn) { windowListeners.get(type)?.delete(fn) },
  requestAnimationFrame(callback) { callback(); return 1 },
  setTimeout() { timerId += 1; return timerId },
  clearTimeout() {},
  matchMedia() { return { matches: true } },
}
globalThis.document = { baseURI: 'http://127.0.0.1:9876/', activeElement: null }
await import('../client.js')

let instances = new Map()
let currentPath = null
let hookIndex = 0
let pendingEffects = []
let dirty = false
let flushing = false
let changes = 0
let currentTree = null
let rootComponent = null
let rootProps = null

function instance(path) {
  let value = instances.get(path)
  if (value === undefined) {
    value = []
    instances.set(path, value)
  }
  return value
}

function schedule() {
  dirty = true
  if (!flushing) queueMicrotask(() => flush())
}

const React = {
  createElement(type, props, ...children) {
    return { type, props: props ?? {}, children: children.flat(Infinity) }
  },
  useState(initial) {
    const hooks = instance(currentPath)
    const index = hookIndex++
    let hook = hooks[index]
    if (hook === undefined) {
      hook = { value: typeof initial === 'function' ? initial() : initial }
      hooks[index] = hook
    }
    const setState = (next) => {
      const value = typeof next === 'function' ? next(hook.value) : next
      if (Object.is(value, hook.value)) return
      hook.value = value
      changes += 1
      schedule()
    }
    return [hook.value, setState]
  },
  useEffect(fn, deps) { registerEffect(fn, deps) },
  useLayoutEffect(fn, deps) { registerEffect(fn, deps) },
  useRef(initial) {
    const hooks = instance(currentPath)
    const index = hookIndex++
    return hooks[index] ?? (hooks[index] = { current: initial })
  },
  useCallback(fn, deps) {
    const hooks = instance(currentPath)
    const index = hookIndex++
    const hook = hooks[index]
    if (hook !== undefined && sameDeps(hook.deps, deps)) return hook.value
    hooks[index] = { value: fn, deps }
    return fn
  },
  useMemo(fn, deps) {
    const hooks = instance(currentPath)
    const index = hookIndex++
    const hook = hooks[index]
    if (hook !== undefined && sameDeps(hook.deps, deps)) return hook.value
    const value = fn()
    hooks[index] = { value, deps }
    return value
  },
}

function sameDeps(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => Object.is(value, b[index]))
}

function registerEffect(fn, deps) {
  const hooks = instance(currentPath)
  const index = hookIndex++
  let hook = hooks[index]
  if (hook === undefined || !sameDeps(hook.deps, deps)) {
    hook = { deps, cleanup: hook?.cleanup }
    hooks[index] = hook
    pendingEffects.push({ hook, fn })
  }
}

function flush() {
  if (flushing) return
  flushing = true
  try {
    let rounds = 0
    while (dirty) {
      dirty = false
      pendingEffects = []
      hookIndex = 0
      currentPath = 'root'
      const out = rootComponent(rootProps)
      const nextTree = expand(out, 'root')
      currentTree = nextTree
      const effects = pendingEffects
      pendingEffects = []
      for (const { hook, fn } of effects) {
        if (typeof hook.cleanup === 'function') hook.cleanup()
        hook.cleanup = fn()
      }
      if (++rounds > 100) throw new Error('render did not settle')
    }
  } finally {
    flushing = false
  }
}

function expand(value, path) {
  if (value === null || value === undefined || typeof value === 'boolean') return null
  if (typeof value === 'string' || typeof value === 'number') return value
  if (Array.isArray(value)) return value.map((entry, index) => expand(entry, `${path}/${index}`))
  if (typeof value.type === 'function') {
    const previousPath = currentPath
    const previousIndex = hookIndex
    currentPath = path
    hookIndex = 0
    const props = { ...value.props, children: value.children.length === 1 ? value.children[0] : value.children }
    const rendered = value.type(props)
    currentPath = previousPath
    hookIndex = previousIndex
    return expand(rendered, path)
  }
  const children = value.children.map((child, index) => expand(child, `${path}/${index}`)).filter((child) => child !== null)
  const node = { type: value.type, props: value.props, children }
  decorate(node)
  if (node.props.ref && typeof node.props.ref === 'object') node.props.ref.current = node
  return node
}

function descendants(node) {
  const out = []
  for (const child of node.children ?? []) {
    if (child !== null && typeof child === 'object') {
      out.push(child, ...descendants(child))
    }
  }
  return out
}

function decorate(node) {
  node.style = {}
  node.scrollHeight = 60
  node.scrollTop = 0
  node.clientHeight = 100
  node.offsetHeight = 300
  node.focus = () => { document.activeElement = node }
  node.scrollIntoView = () => {}
  node.getBoundingClientRect = () => ({ left: 100, top: 50, right: 200, bottom: 80, width: 100, height: 30 })
  node.addEventListener = () => {}
  node.removeEventListener = () => {}
  node.querySelector = (selector) => node.querySelectorAll(selector)[0] ?? null
  node.querySelectorAll = (selector) => {
    if (selector === '[data-active="true"]') {
      return descendants(node).filter((child) => child.props?.['data-active'] === 'true')
    }
    return descendants(node).filter((child) => (
      (child.type === 'input' || child.type === 'button')
      && child.props.disabled !== true
      && child.props.tabIndex !== -1
    ))
  }
  if (node.type === 'textarea' || node.type === 'input') node.scrollHeight = 60
}

function find(node, predicate) {
  if (node === null || typeof node !== 'object') return null
  if (predicate(node)) return node
  for (const child of node.children ?? []) {
    const found = find(child, predicate)
    if (found !== null) return found
  }
  return null
}

function findAll(node, predicate, out = []) {
  if (node === null || typeof node !== 'object') return out
  if (predicate(node)) out.push(node)
  for (const child of node.children ?? []) findAll(child, predicate, out)
  return out
}

function json(value) {
  return JSON.stringify(value, (key, entry) => (key === 'ref' ? undefined : entry))
}

function textOf(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(textOf).join('')
  return (value.children ?? []).map(textOf).join('')
}

const CATALOG = [
  { code: 'zh', name: 'Chinese' },
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'French' },
  { code: 'it', name: 'Italian' },
  { code: 'ja', name: 'Japanese' },
]

const registrations = []
let dictionaries = null
let activeLocale = 'en'
function translate(key, params) {
  let template = dictionaries[activeLocale]?.[key] ?? dictionaries.en[key]
  assert.equal(typeof template, 'string', `missing translation key ${key}`)
  if (params !== undefined) {
    for (const [name, value] of Object.entries(params)) template = template.replaceAll(`{${name}}`, String(value))
  }
  return template
}

const plugin = captured.factory((name) => {
  assert.equal(name, 'react')
  return React
})
assert.deepEqual(plugin.inject, ['slots', 'locale'])
plugin.apply({
  effect(fn) { return fn() },
  locale: {
    register(namespace, dicts) { assert.equal(namespace, 'dsh-translator'); dictionaries = dicts; return () => {} },
    bind() { return translate },
  },
  slots: {
    inject(name, callback) { callback() },
    register(options, component) { registrations.push({ options, component }); return () => {} },
  },
})
const TranslatorPage = registrations[1].component

const encoder = new TextEncoder()

function jsonResponse(payload, status = 200) {
  return new Response(json(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function ndjsonResponse(events) {
  return new Response(new ReadableStream({
    start(controller) {
      for (const event of events) controller.enqueue(encoder.encode(`${json(event)}\n`))
      controller.close()
    },
  }), { status: 200, headers: { 'content-type': 'application/x-ndjson' } })
}

function doneEvents(text, translation = 'Ciao mondo', id = 'exchange-1') {
  return [
    { type: 'delta', text: translation.slice(0, 4) },
    { type: 'delta', text: translation.slice(4) },
    {
      type: 'done',
      exchange: { id, source: text, translation, from: 'zh', to: 'en', createdAt: 1_700_000_000_000 },
      maxHistory: 20,
    },
  ]
}

function noopTranslate() {
  return ndjsonResponse(doneEvents('Hello'))
}

function start(options = {}) {
  instances = new Map()
  currentPath = null
  hookIndex = 0
  pendingEffects = []
  dirty = false
  flushing = false
  changes = 0
  currentTree = null
  activeLocale = options.locale ?? 'en'
  document.activeElement = null
  windowListeners.clear()
  const calls = []
  const routes = {
    history: (init) => (init.method === 'DELETE'
      ? jsonResponse({ ok: true })
      : jsonResponse({ ok: true, maxHistory: options.maxHistory ?? 20, history: options.history ?? [] })),
    languages: () => jsonResponse({
      ok: true,
      languages: options.languages ?? CATALOG,
      defaults: { from: 'zh', to: 'en' },
    }),
    translate: options.translate ?? noopTranslate,
  }
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input)
    for (const [suffix, handler] of Object.entries(routes)) {
      if (url.endsWith(`/${suffix}`)) {
        calls.push({ suffix, url, init })
        return handler(init)
      }
    }
    throw new Error(`unexpected fetch ${url}`)
  }
  rootComponent = TranslatorPage
  rootProps = { t: translate }
  dirty = true
  flush()
  return { calls }
}

async function settle() {
  let idle = 0
  for (let round = 0; round < 60 && idle < 3; round += 1) {
    const before = changes
    await Promise.resolve()
    flush()
    await new Promise((resolve) => setImmediate(resolve))
    flush()
    if (changes === before) idle += 1
    else idle = 0
  }
}

async function typeDraft(text) {
  const textarea = find(currentTree, (node) => node.type === 'textarea')
  assert.ok(textarea, 'textarea exists')
  textarea.props.onChange({ target: { value: text } })
  await settle()
  return textarea
}

function keyEvent(overrides = {}) {
  const event = {
    key: 'Enter',
    shiftKey: false,
    keyCode: 13,
    nativeEvent: { isComposing: false, keyCode: 13 },
    preventDefault() { event.defaultPrevented = true },
    defaultPrevented: false,
    ...overrides,
  }
  return event
}

function pressEnterOnTextarea(overrides = {}) {
  const textarea = find(currentTree, (node) => node.type === 'textarea')
  assert.ok(textarea, 'textarea exists')
  const event = keyEvent(overrides)
  textarea.props.onKeyDown(event)
  return event
}

function byClass(name) {
  return (node) => node.props?.className === name
}

test('initial history and language responses are applied to the page', async () => {
  start({
    maxHistory: 7,
    history: [
      { id: 'old-1', source: '你好', translation: 'Hello', from: 'zh', to: 'en', createdAt: 100 },
    ],
    languages: CATALOG,
  })
  await settle()
  assert.match(json(currentTree), /Hello/)
  assert.match(json(currentTree), /1 \/ 7/)
  assert.ok(find(currentTree, byClass('dt-copy')))
  assert.equal(find(currentTree, (node) => node.type === 'textarea').props.value, '')
  assert.match(json(currentTree), /Enter to translate/)
  assert.ok(find(currentTree, (node) => node.props?.['aria-label'] === 'Input language: Chinese. Click to change.'))
})

test('Enter ignores whitespace-only drafts and otherwise sends the selected pair', async () => {
  const { calls } = start()
  await settle()
  await typeDraft('   ')
  assert.equal(find(currentTree, (node) => node.props?.['aria-label'] === 'Translate').props.disabled, true)
  const ignored = pressEnterOnTextarea()
  assert.equal(ignored.defaultPrevented, false)
  await settle()
  assert.equal(calls.some((call) => call.suffix === 'translate'), false)

  await typeDraft('Hello')
  const sent = pressEnterOnTextarea()
  assert.equal(sent.defaultPrevented, true)
  await settle()
  const translateCall = calls.find((call) => call.suffix === 'translate')
  assert.ok(translateCall)
  const body = JSON.parse(translateCall.init.body)
  assert.deepEqual(body, { text: 'Hello', from: 'zh', to: 'en' })
  assert.equal(textOf(find(currentTree, byClass('dt-translation'))), 'Ciao mondo')
  assert.equal(find(currentTree, (node) => node.type === 'textarea').props.value, '')
  assert.ok(find(currentTree, (node) => node.props?.['aria-label'] === 'Copy translation'))
})

test('Enter during IME composition does not send or select a picker entry', async () => {
  const { calls } = start()
  await settle()
  await typeDraft('你好')
  const composing = pressEnterOnTextarea({ nativeEvent: { isComposing: true, keyCode: 13 } })
  assert.equal(composing.defaultPrevented, false)
  const legacyComposing = pressEnterOnTextarea({ nativeEvent: { isComposing: false, keyCode: 229 } })
  assert.equal(legacyComposing.defaultPrevented, false)
  await settle()
  assert.equal(calls.some((call) => call.suffix === 'translate'), false)
  assert.equal(find(currentTree, (node) => node.type === 'textarea').props.value, '你好')

  // Open the input language picker and filter it to French.
  find(currentTree, byClass('dt-language')).props.onClick()
  await settle()
  assert.ok(find(currentTree, (node) => node.props?.role === 'dialog'))
  const search = find(currentTree, (node) => node.type === 'input' && node.props.role === 'combobox')
  search.props.onChange({ target: { value: 'fr' } })
  await settle()
  let dialog = find(currentTree, (node) => node.props?.role === 'dialog')
  let searchNow = find(currentTree, (node) => node.type === 'input' && node.props.role === 'combobox')
  const composingEnter = keyEvent({ target: searchNow, nativeEvent: { isComposing: true, keyCode: 229 } })
  dialog.props.onKeyDown(composingEnter)
  assert.equal(composingEnter.defaultPrevented, false)
  await settle()
  assert.ok(find(currentTree, (node) => node.props?.role === 'dialog'), 'picker stays open during composition')
  dialog = find(currentTree, (node) => node.props?.role === 'dialog')
  searchNow = find(currentTree, (node) => node.type === 'input' && node.props.role === 'combobox')
  const plainEnter = keyEvent({ target: searchNow })
  dialog.props.onKeyDown(plainEnter)
  assert.equal(plainEnter.defaultPrevented, true)
  await settle()
  assert.equal(find(currentTree, (node) => node.props?.role === 'dialog'), null)
  assert.ok(find(currentTree, (node) => node.props?.['aria-label'] === 'Input language: French. Click to change.'))
})

test('Stop aborts the request, removes the partial exchange and restores a combined draft', async () => {
  let streamController = null
  let aborted = false
  const { calls } = start({
    translate(init) {
      const stream = new ReadableStream({
        start(controller) {
          streamController = controller
          controller.enqueue(encoder.encode('{"type":"delta","text":"part"}\n'))
        },
      })
      init.signal.addEventListener('abort', () => {
        aborted = true
        try { streamController.error(new DOMException('Aborted', 'AbortError')) } catch {}
      }, { once: true })
      return new Response(stream, { status: 200, headers: { 'content-type': 'application/x-ndjson' } })
    },
  })
  await settle()
  await typeDraft('Hello world')
  pressEnterOnTextarea()
  await settle()
  assert.equal(textOf(find(currentTree, byClass('dt-translation'))), 'part')
  const stopButton = find(currentTree, (node) => node.props?.['aria-label'] === 'Stop translation')
  assert.ok(stopButton)

  await typeDraft('next draft')
  find(currentTree, (node) => node.props?.['aria-label'] === 'Stop translation').props.onClick()
  await settle()
  assert.equal(aborted, true)
  assert.equal(calls.find((call) => call.suffix === 'translate').init.signal.aborted, true)
  assert.equal(find(currentTree, byClass('dt-translation')), null)
  assert.equal(find(currentTree, (node) => node.type === 'textarea').props.value, 'Hello world\nnext draft')
  assert.match(json(currentTree), /Translation stopped\./)
})

test('server and stream error codes are mapped to the active locale', async () => {
  start({
    locale: 'zh',
    translate: () => jsonResponse({ ok: false, error: 'text-too-long', limit: 100, message: 'Text is too long (max 100 characters).' }, 413),
  })
  await settle()
  await typeDraft('x'.repeat(101))
  pressEnterOnTextarea()
  await settle()
  const errorText = textOf(find(currentTree, byClass('dt-error-text')))
  assert.equal(errorText, '文本过长（最多 100 个字符）。')
  assert.match(json(currentTree), /重试/)
})

test('a stream error event is mapped by code and leaves the item retryable', async () => {
  start({
    locale: 'zh',
    translate: () => ndjsonResponse([
      { type: 'delta', text: '部分' },
      { type: 'error', code: 'length-limit', message: 'The translation was cut off because it reached the length limit. Try a shorter text.' },
    ]),
  })
  await settle()
  await typeDraft('long text')
  pressEnterOnTextarea()
  await settle()
  assert.equal(textOf(find(currentTree, byClass('dt-error-text'))), '翻译已达到长度上限而被截断。请尝试更短的文本。')
  assert.ok(find(currentTree, (node) => node.props?.className === 'dt-retry'))
})

test('successful completion replaces the pending id, trims to the server limit and clears the draft', async () => {
  const history = [
    { id: 'a', source: 'A', translation: 'TA', from: 'zh', to: 'en', createdAt: 1 },
    { id: 'b', source: 'B', translation: 'TB', from: 'zh', to: 'en', createdAt: 2 },
  ]
  const { calls } = start({
    history,
    maxHistory: 2,
    translate: () => ndjsonResponse([
      { type: 'delta', text: '新' },
      { type: 'delta', text: '翻译' },
      { type: 'done', exchange: { id: 'c', source: 'C', translation: '新翻译', from: 'zh', to: 'en', createdAt: 3 }, maxHistory: 2 },
    ]),
  })
  await settle()
  await typeDraft('C')
  pressEnterOnTextarea()
  await settle()
  const exchanges = findAll(currentTree, byClass('dt-exchange'))
  assert.equal(exchanges.length, 2)
  const serialized = json(exchanges)
  assert.equal(serialized.includes('"source":"A"'), false)
  assert.equal(serialized.includes('新翻译'), true)
  assert.match(json(currentTree), /2 \/ 2/)
  assert.equal(find(currentTree, (node) => node.type === 'textarea').props.value, '')
  assert.ok(calls.some((call) => call.suffix === 'translate'))
})

test('a failed clear announces and reloads host history, replacing the emptied list', async () => {
  const history = [{ id: 'a', source: 'A', translation: 'TA', from: 'zh', to: 'en', createdAt: 1 }]
  start({
    history,
    translate: noopTranslate,
  })
  // Replace the delete handler after start so the first DELETE fails and the follow-up GET works.
  await settle()
  assert.ok(find(currentTree, byClass('dt-clear')))
  const originalFetch = globalThis.fetch
  let deletes = 0
  globalThis.fetch = async (input, init = {}) => {
    if (String(input).endsWith('/history') && init.method === 'DELETE') {
      deletes += 1
      return jsonResponse({ ok: false, error: 'boom' }, 500)
    }
    return originalFetch(input, init)
  }
  find(currentTree, byClass('dt-clear')).props.onClick()
  await settle()
  assert.equal(deletes, 1)
  assert.match(json(currentTree), /The history could not be cleared\. Reloading the previous history\./)
  assert.match(json(currentTree), /TA/)
})
