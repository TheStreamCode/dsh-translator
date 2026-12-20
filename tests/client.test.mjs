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
assert.deepEqual(plugin.inject, ['slots', 'locale'])

const registered = []
let dictionaries = null
let activeLocale = 'en'
let effectCalls = 0
const locale = {
  register(namespace, dicts) {
    assert.equal(namespace, 'dsh-translator')
    dictionaries = dicts
    return () => {}
  },
  bind(namespace) {
    assert.equal(namespace, 'dsh-translator')
    return translate
  },
}
function translate(key, params) {
  let template = dictionaries[activeLocale]?.[key] ?? dictionaries.en[key]
  assert.equal(typeof template, 'string', `missing key ${key}`)
  if (params !== undefined) {
    for (const [name, value] of Object.entries(params)) template = template.replaceAll(`{${name}}`, String(value))
  }
  return template
}
plugin.apply({
  effect(fn) { effectCalls += 1; return fn() },
  locale,
  slots: {
    inject(slotName, callback) { callback() },
    register(options, component) {
      registered.push({ options, component })
      return () => {}
    },
  },
})
assert.equal(effectCalls, 1)
assert.equal(registered.length, 2)
assert.equal(registered[0].options.name, 'sidebar.panellist')
assert.equal(registered[0].options.id, 'translator')
assert.equal(registered[0].options.label(), 'Translator')
assert.equal(registered[1].options.name, 'main')
assert.equal(registered[1].options.key, 'translator')
assert.equal(registered[1].options.locale, 'dsh-translator')

const locales = ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
assert.deepEqual(Object.keys(dictionaries).sort(), [...locales].sort())
const englishKeys = Object.keys(dictionaries.en)
assert.equal(englishKeys.length, 57)
for (const localeId of locales) {
  assert.deepEqual(Object.keys(dictionaries[localeId]).sort(), [...englishKeys].sort(), `${localeId} key set`)
  for (const key of englishKeys) {
    const placeholders = [...dictionaries.en[key].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
    const translated = [...dictionaries[localeId][key].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
    assert.deepEqual(translated, placeholders, `${localeId} ${key} placeholders`)
    assert.ok(dictionaries[localeId][key].length > 0, `${localeId} ${key} is translated`)
  }
}

activeLocale = 'zh'
assert.equal(registered[0].options.label(), '翻译')
activeLocale = 'en'

const iconTree = registered[0].component({ size: 18 })
assert.equal(iconTree.type, 'svg')
assert.equal(iconTree.props.width, 18)

const pageTree = registered[1].component({ t: translate })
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

activeLocale = 'zh'
const chinese = JSON.stringify(registered[1].component({ t: translate }))
assert.match(chinese, /"dt-title".*翻译/)
assert.match(chinese, /输入语言：Chinese。点击更改。/)
assert.match(chinese, /用Chinese书写…/)
assert.match(chinese, /正在加载历史…/)
activeLocale = 'en'

console.log('translator client smoke test: all assertions passed')
