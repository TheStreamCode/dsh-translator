import assert from 'node:assert/strict'

let captured = null
globalThis.window = { __ModuleLoader__: { load(spec) { captured = spec } } }
await import('../client.js')

assert.equal(captured.id, '@thestreamcode/dsh-translator')
const calls = []
const React = {
  createElement(type, props, ...children) {
    calls.push(type)
    if (typeof type === 'function') return type({ ...(props ?? {}), children })
    return { type, props: props ?? {}, children }
  },
  useState(initial) {
    return [typeof initial === 'function' ? initial() : initial, () => {}]
  },
  useEffect() {},
  useLayoutEffect() {},
  useRef(initial) { return { current: initial } },
  useCallback(fn) { return fn },
  useMemo(fn) { return fn() },
}
const plugin = captured.factory((name) => {
  assert.equal(name, 'react')
  return React
})
assert.deepEqual(plugin.inject, ['slots'])

const registered = []
plugin.apply({
  slots: {
    inject(slotName, callback) { callback() },
    register(options, component) {
      registered.push({ options, component })
      return () => {}
    },
  },
})
assert.equal(registered.length, 2)
assert.equal(registered[0].options.name, 'sidebar.panellist')
assert.equal(registered[0].options.id, 'translator')
assert.equal(registered[0].options.label(), 'Translator')
assert.equal(registered[1].options.name, 'main')
assert.equal(registered[1].options.key, 'translator')

const iconTree = registered[0].component({ size: 18 })
assert.equal(iconTree.type, 'svg')
assert.equal(iconTree.props.width, 18)

const pageTree = registered[1].component({})
const serialized = JSON.stringify(pageTree)
assert.match(serialized, /Type in Chinese\./)
assert.match(serialized, /The English translation appears here\./)
assert.match(serialized, /Write in Chinese/)
assert.match(serialized, /Input language: Chinese\. Click to change\./)
assert.match(serialized, /Output language: English\. Click to change\./)
assert.match(serialized, /Swap input and output languages/)
assert.match(serialized, /Translation languages/)
assert.match(serialized, /"aria-haspopup":"dialog"/)
assert.equal(serialized.includes('English \\u21C4 Italian'), false)
assert.match(serialized, /Loading history/)
assert.match(serialized, /"dir":"auto"/)
assert.match(serialized, /"lang":"zh"/)
assert.equal(serialized.includes('Enter to translate'), false)
assert.match(serialized, /aria-label":"Translator"/)
assert.equal(calls.includes('style'), true)

console.log('translator client smoke test: all assertions passed')
