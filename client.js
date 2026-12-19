window.__ModuleLoader__.load({
  id: '@thestreamcode/dsh-translator',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    const API_BASE = 'api/dsh-translator'
    const DEFAULT_FROM = 'zh'
    const DEFAULT_TO = 'en'
    const FALLBACK_LANGUAGES = Object.freeze([
      Object.freeze({ code: 'zh', name: 'Chinese' }),
      Object.freeze({ code: 'en', name: 'English' }),
    ])

    function apiUrl(endpoint) {
      try {
        return new URL(`${API_BASE}/${endpoint}`, document.baseURI).toString()
      } catch {
        return `/${API_BASE}/${endpoint}`
      }
    }

    function normalizeSearch(value) {
      try {
        return String(value).normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
      } catch {
        return String(value).toLowerCase()
      }
    }

    const CSS = `
.dt-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.dt-page * { box-sizing: border-box; }
.dt-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 26px 32px 14px;
}
.dt-header-title { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; min-width: 0; }
.dt-title { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.2; }
.dt-language-pair { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 1px; min-width: 0; }
.dt-language-wrap { position: relative; display: inline-flex; min-width: 0; }
.dt-language {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 230px;
  padding: 4px 7px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .15s ease;
}
.dt-language:hover, .dt-language[aria-expanded='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.dt-language-caret { flex: none; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1; }
.dt-swap {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: color .15s ease, background-color .15s ease;
}
.dt-swap:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dt-swap:disabled { opacity: .35; cursor: default; }
.dt-picker {
  position: absolute;
  z-index: 40;
  top: calc(100% + 6px);
  left: 0;
  display: flex;
  flex-direction: column;
  width: 300px;
  max-width: calc(100vw - 36px);
  max-height: calc(100vh - 16px);
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.dt-picker-backdrop { position: fixed; inset: 0; z-index: 39; background: transparent; }
.dt-picker-search {
  width: 100%;
  flex: none;
  padding: 11px 13px;
  border: none;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  border-radius: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  outline: none;
}
.dt-picker-search::placeholder { color: var(--dsw-alias-label-secondary); }
.dt-picker-list { margin: 0; padding: 5px; list-style: none; min-height: 0; max-height: 292px; overflow-y: auto; }
.dt-language-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 7px 9px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}
.dt-language-option.active { background: var(--dsw-alias-interactive-bg-hover); }
.dt-language-option[aria-selected='true'] .dt-language-code { color: var(--dsw-alias-state-business-primary); }
.dt-language-code { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.dt-picker-empty { margin: 0; padding: 16px 13px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.dt-picker-note { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; margin: 0; padding: 8px 12px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; }
.dt-picker-retry { border: none; border-radius: 6px; padding: 3px 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11.5px; text-decoration: underline; cursor: pointer; }
.dt-picker-retry:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dt-header-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.dt-count { padding-right: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.dt-clear, .dt-copy, .dt-retry {
  font: inherit;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  border-radius: 8px;
  transition: color .15s ease, background-color .15s ease;
}
.dt-clear { font-size: 12.5px; padding: 5px 10px; }
.dt-clear:hover, .dt-copy:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dt-clear:focus-visible, .dt-copy:focus-visible, .dt-retry:focus-visible, .dt-send:focus-visible,
.dt-language:focus-visible, .dt-swap:focus-visible, .dt-language-option:focus-visible, .dt-picker-search:focus-visible,
.dt-picker-retry:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dt-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; }
.dt-column {
  display: flex;
  flex-direction: column;
  gap: 36px;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 14px 32px 36px;
}
.dt-exchange { display: flex; flex-direction: column; gap: 10px; }
.dt-exchange-direction { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.4; }
.dt-source {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dt-result { display: flex; align-items: flex-start; gap: 16px; }
.dt-translation {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 21px;
  font-weight: 450;
  line-height: 1.5;
  letter-spacing: -0.005em;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dt-copy { flex: none; margin-top: 6px; padding: 4px 9px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dt-caret {
  display: inline-block;
  width: 2px;
  height: 1.05em;
  margin-left: 3px;
  vertical-align: -0.16em;
  border-radius: 1px;
  background: var(--dsw-alias-brand-primary);
  animation: dt-blink 1.05s linear infinite;
}
@keyframes dt-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
.dt-error { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.dt-error-text { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 14px; line-height: 1.5; }
.dt-retry {
  font-size: 12.5px;
  padding: 5px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
}
.dt-retry:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dt-retry:disabled { opacity: .45; cursor: default; }
.dt-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 24px 32px 104px;
  text-align: center;
}
.dt-emblem { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; line-height: 1; user-select: none; }
.dt-emblem-lead, .dt-emblem-trail {
  font-size: clamp(42px, 6.4vw, 68px);
  font-weight: 600;
  line-height: 0.9;
  letter-spacing: -0.045em;
}
.dt-emblem-lead { color: var(--dsw-alias-label-primary); }
.dt-emblem-trail { color: var(--dsw-alias-label-tertiary); }
.dt-emblem-arrow { width: clamp(40px, 5.4vw, 60px); height: auto; color: var(--dsw-alias-brand-primary); }
.dt-empty-title { margin: 0 0 8px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 500; }
.dt-empty-text { margin: 0; max-width: 36ch; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.6; }
.dt-composer-wrap { flex: none; width: 100%; max-width: 780px; margin: 0 auto; padding: 0 32px 22px; }
.dt-composer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 9px 10px 9px 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 24px;
  background: var(--dsw-alias-bg-layer-1);
  transition: border-color .15s ease;
}
.dt-composer:focus-within { border-color: var(--dsw-alias-state-business-primary); }
.dt-input {
  flex: 1;
  min-width: 0;
  max-height: 168px;
  padding: 5px 0;
  overflow-y: auto;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 15px;
  line-height: 1.55;
}
.dt-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
.dt-send {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--dsw-alias-button-info-fill);
  color: var(--dsw-alias-label-on-color);
  cursor: pointer;
  transition: background-color .15s ease, opacity .15s ease;
}
.dt-send:hover:not(:disabled) { background: var(--dsw-alias-button-info-hover); }
.dt-send:disabled { opacity: .32; cursor: default; }
.dt-hint { margin: 9px 0 0; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dt-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
[data-platform='darwin'] .dt-header { padding-top: calc(26px + var(--dsh-frame-top-clearance, 0px)); }
@media (max-width: 640px) {
  .dt-header { padding: 18px 16px 10px; }
  .dt-column { gap: 28px; padding: 10px 16px 28px; }
  .dt-translation { font-size: 19px; }
  .dt-composer-wrap { padding: 0 16px 14px; }
  .dt-header { flex-wrap: wrap; row-gap: 10px; }
  .dt-header-title { flex-basis: 100%; }
  .dt-header-actions { margin-left: auto; }
  [data-platform='darwin'] .dt-header { padding-top: calc(18px + var(--dsh-frame-top-clearance, 0px)); }
}
@media (pointer: coarse) {
  .dt-input { font-size: 16px; }
  .dt-send { width: 40px; height: 40px; }
  .dt-language, .dt-swap { min-height: 36px; }
  .dt-clear, .dt-copy, .dt-retry { min-height: 36px; padding-top: 8px; padding-bottom: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .dt-caret { animation: none; }
  .dt-send, .dt-clear, .dt-copy, .dt-retry, .dt-composer, .dt-language, .dt-swap { transition: none; }
}
`

    function TranslatorIcon({ size }) {
      const edge = typeof size === 'number' ? size : 18
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { d: 'M4.5 9h14M15 5.5 18.5 9 15 12.5' }),
        h('path', { d: 'M19.5 15h-14M9 11.5 5.5 15 9 18.5' }),
      )
    }

    function SendIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M12 19V5M6 11l6-6 6 6' }))
    }

    function StopIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('rect', { x: 6.5, y: 6.5, width: 11, height: 11, rx: 2.4, fill: 'currentColor' }),
      )
    }

    function LanguagePicker({
      side,
      currentCode,
      languages,
      onChoose,
      onClose,
      anchorRef,
      catalogUnavailable = false,
      onRetryLanguages,
    }) {
      const [query, setQuery] = useState('')
      const [activeCode, setActiveCode] = useState(currentCode)
      const [placement, setPlacement] = useState(null)
      const searchRef = useRef(null)
      const listRef = useRef(null)
      const dialogRef = useRef(null)
      const normalizedQuery = normalizeSearch(query.trim())
      const filtered = languages.filter((language) => (
        normalizedQuery.length === 0
        || normalizeSearch(language.name).includes(normalizedQuery)
        || language.code.toLowerCase().includes(normalizedQuery)
      ))
      const selectedIndex = filtered.findIndex((language) => language.code === activeCode)
      const active = selectedIndex >= 0
        ? selectedIndex
        : (filtered.length > 0 ? 0 : -1)

      useEffect(() => {
        try { searchRef.current?.focus() } catch { /* The picker may have closed. */ }
      }, [])

      useLayoutEffect(() => {
        const anchor = anchorRef?.current
        if (!anchor) return undefined
        const place = () => {
          const rect = anchor.getBoundingClientRect()
          const width = Math.min(300, Math.max(0, window.innerWidth - 16))
          const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
          const panel = dialogRef.current
          const height = panel ? panel.offsetHeight : 0
          let top = rect.bottom + 6
          if (height > 0 && top + height > window.innerHeight - 8) {
            top = Math.max(8, rect.top - height - 6)
          }
          setPlacement({ left, top, width })
        }
        place()
        window.addEventListener('resize', place)
        return () => window.removeEventListener('resize', place)
      }, [anchorRef, filtered.length])

      useEffect(() => {
        const el = listRef.current?.querySelector('[data-active="true"]')
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' })
      }, [active, query])

      const changeQuery = useCallback((event) => {
        setQuery(event.target.value)
        setActiveCode('')
      }, [])

      const onKeyDown = useCallback((event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
          return
        }
        if (event.key === 'Tab') {
          const dialog = dialogRef.current
          if (!dialog) return
          const focusable = [...dialog.querySelectorAll('input:not([disabled]), button:not([disabled]):not([tabindex="-1"])')]
          if (focusable.length === 0) return
          event.preventDefault()
          const index = focusable.indexOf(document.activeElement)
          const next = event.shiftKey
            ? focusable[(index <= 0 ? focusable.length : index) - 1]
            : focusable[(index + 1) % focusable.length]
          next?.focus()
          return
        }
        if (event.target !== searchRef.current || filtered.length === 0) return
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setActiveCode(filtered[(active + 1) % filtered.length].code)
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          setActiveCode(filtered[(active - 1 + filtered.length) % filtered.length].code)
        } else if (event.key === 'Enter') {
          event.preventDefault()
          if (filtered[active]) onChoose(filtered[active])
        }
      }, [active, filtered, onChoose, onClose])

      return h('div', { className: 'dt-picker-layer' },
        h('div', { className: 'dt-picker-backdrop', onClick: onClose }),
        h('div', {
          ref: dialogRef,
          className: 'dt-picker',
          style: placement === null
            ? { visibility: 'hidden' }
            : { position: 'fixed', left: `${placement.left}px`, top: `${placement.top}px`, width: `${placement.width}px`, maxWidth: 'none', right: 'auto', bottom: 'auto' },
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': `Choose ${side === 'from' ? 'input' : 'output'} language`,
          onKeyDown,
        },
          h('input', {
            ref: searchRef,
            className: 'dt-picker-search',
            type: 'search',
            role: 'combobox',
            value: query,
            onChange: changeQuery,
            placeholder: 'Search languages',
            'aria-label': 'Search languages',
            'aria-controls': 'dt-language-listbox',
            'aria-expanded': true,
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            'aria-activedescendant': active >= 0 ? `dt-language-option-${active}` : undefined,
            autoComplete: 'off',
            spellCheck: false,
          }),
          h('div', {
            ref: listRef,
            id: 'dt-language-listbox',
            className: 'dt-picker-list',
            role: 'listbox',
            'aria-label': 'Languages',
          },
            filtered.length === 0
              ? h('p', { className: 'dt-picker-empty' }, `No language matches "${query.trim()}".`)
              : filtered.map((language, index) => h('button', {
                  key: language.code,
                  id: `dt-language-option-${index}`,
                  type: 'button',
                  role: 'option',
                  tabIndex: -1,
                  'aria-selected': language.code === currentCode,
                  'data-active': index === active ? 'true' : 'false',
                  className: `dt-language-option${index === active ? ' active' : ''}`,
                  onMouseEnter: () => setActiveCode(language.code),
                  onClick: () => onChoose(language),
                },
                  h('span', null, language.name),
                  h('span', { className: 'dt-language-code' }, language.code.toUpperCase()),
            )),
          ),
          catalogUnavailable && typeof onRetryLanguages === 'function'
            ? h('div', { className: 'dt-picker-note', role: 'status' },
                h('span', null, 'The full language catalog did not load. Only Chinese and English are available. '),
                h('button', { type: 'button', className: 'dt-picker-retry', onClick: onRetryLanguages }, 'Retry'),
              )
            : null,
        ),
      )
    }

    function EmptyState({ sourceLanguage, targetLanguage }) {
      return h('div', { className: 'dt-empty' },
        h('div', { className: 'dt-emblem', 'aria-hidden': true },
          h('span', { className: 'dt-emblem-lead' }, sourceLanguage.code.toUpperCase()),
          h('svg', {
            className: 'dt-emblem-arrow', viewBox: '0 0 72 24', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
          }, h('path', { d: 'M6 12h60M59 5l7 7-7 7' })),
          h('span', { className: 'dt-emblem-trail' }, targetLanguage.code.toUpperCase()),
        ),
        h('p', { className: 'dt-empty-title' }, `Type in ${sourceLanguage.name}.`),
        h('p', { className: 'dt-empty-text' }, `The ${targetLanguage.name} translation appears here. Each message is translated on its own.`),
      )
    }

    function Exchange({ item, copied, onCopy, onRetry, retryDisabled, languageName }) {
      const streaming = item.status === 'streaming'
      const failed = item.status === 'error'
      return h('article', { className: 'dt-exchange', 'aria-busy': streaming ? 'true' : undefined },
        h('p', { className: 'dt-exchange-direction' }, `${languageName(item.from)} \u2192 ${languageName(item.to)}`),
        h('p', { className: 'dt-source', dir: 'auto', lang: item.from }, item.source),
        failed
          ? h('div', { className: 'dt-error', role: 'alert' },
              h('p', { className: 'dt-error-text' }, item.error || 'Translation failed. Try again.'),
              h('button', {
                type: 'button',
                className: 'dt-retry',
                disabled: retryDisabled === true,
                onClick: () => onRetry(item),
              }, 'Try again'),
            )
          : h('div', { className: 'dt-result' },
              h('p', { className: 'dt-translation', dir: 'auto', lang: item.to },
                item.translation,
                streaming ? h('span', { className: 'dt-caret', 'aria-hidden': true }) : null,
              ),
              !streaming
                ? h('button', {
                    type: 'button',
                    className: 'dt-copy',
                    'aria-label': copied ? 'Translation copied' : 'Copy translation',
                    onClick: () => onCopy(item),
                  }, copied ? 'Copied' : 'Copy')
                : null,
            ),
      )
    }

    function TranslatorPage() {
      const [items, setItems] = useState([])
      const [draft, setDraft] = useState('')
      const [maxHistory, setMaxHistory] = useState(20)
      const [activeId, setActiveId] = useState(null)
      const [copiedId, setCopiedId] = useState(null)
      const [announcement, setAnnouncement] = useState('')
      const [languages, setLanguages] = useState(FALLBACK_LANGUAGES)
      const [fromCode, setFromCode] = useState(DEFAULT_FROM)
      const [toCode, setToCode] = useState(DEFAULT_TO)
      const [pickerSide, setPickerSide] = useState(null)
      const [languageCatalogError, setLanguageCatalogError] = useState(false)
      const [languageReloadKey, setLanguageReloadKey] = useState(0)
      const [historyReady, setHistoryReady] = useState(false)
      const abortRef = useRef(null)
      const abortIntentRef = useRef(null)
      const mountedRef = useRef(true)
      const scrollRef = useRef(null)
      const inputRef = useRef(null)
      const fromButtonRef = useRef(null)
      const toButtonRef = useRef(null)
      const stickRef = useRef(true)
      const copyTimerRef = useRef(null)
      const maxHistoryRef = useRef(20)
      const historyTouchedRef = useRef(false)
      const historyReadyRef = useRef(false)

      useEffect(() => {
        mountedRef.current = true
        let alive = true
        fetch(apiUrl('history'), { headers: { accept: 'application/json' } })
          .then((response) => (response.ok ? response.json() : null))
          .then((data) => {
            if (!alive || !data || data.ok !== true || !Array.isArray(data.history)) return
            if (typeof data.maxHistory === 'number' && data.maxHistory > 0) {
              maxHistoryRef.current = data.maxHistory
              setMaxHistory(data.maxHistory)
            }
            if (!historyTouchedRef.current) {
                setItems(data.history.map((entry) => ({
                  ...entry,
                  status: 'done',
                  from: typeof entry.from === 'string' ? entry.from : DEFAULT_FROM,
                  to: typeof entry.to === 'string' ? entry.to : DEFAULT_TO,
                })))
            }
          })
          .catch(() => {})
          .finally(() => {
            if (!alive) return
            historyReadyRef.current = true
            setHistoryReady(true)
          })
        return () => {
          alive = false
          mountedRef.current = false
          abortIntentRef.current = 'unmount'
          abortRef.current?.abort()
          if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
        }
      }, [])

      useEffect(() => {
        let alive = true
        setLanguageCatalogError(false)
        fetch(apiUrl('languages'), { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('The language catalog request failed.')
            return response.json()
          })
          .then((data) => {
            if (!data || data.ok !== true || !Array.isArray(data.languages)) throw new Error('The language catalog response is invalid.')
            const clean = data.languages
              .filter((language) => language && typeof language.code === 'string' && typeof language.name === 'string')
              .map((language) => ({ code: language.code, name: language.name }))
            if (clean.length === 0) throw new Error('The language catalog is empty.')
            if (alive) setLanguages(clean)
          })
          .catch(() => {
            if (alive) setLanguageCatalogError(true)
          })
        return () => { alive = false }
      }, [languageReloadKey])

      const retryLanguages = useCallback(() => {
        setLanguageReloadKey((value) => value + 1)
      }, [])

      useLayoutEffect(() => {
        if (!stickRef.current) return
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [items])

      useLayoutEffect(() => {
        const el = inputRef.current
        if (!el) return
        el.style.height = 'auto'
        el.style.height = `${Math.min(el.scrollHeight, 168)}px`
      }, [draft])

      const handleScroll = useCallback(() => {
        const el = scrollRef.current
        if (!el) return
        stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }, [])

      const languageByCode = useMemo(() => new Map(languages.map((language) => [language.code, language])), [languages])
      const pickerLanguages = useMemo(() => [...languages].sort((a, b) => a.name.localeCompare(b.name, 'en')), [languages])
      const languageName = useCallback((code) => languageByCode.get(code)?.name ?? String(code ?? '').toUpperCase(), [languageByCode])
      const sourceLanguage = languageByCode.get(fromCode) ?? { code: fromCode, name: fromCode.toUpperCase() }
      const targetLanguage = languageByCode.get(toCode) ?? { code: toCode, name: toCode.toUpperCase() }

      const send = useCallback(async (rawText, sourceCode, targetCode) => {
        const text = typeof rawText === 'string' ? rawText : ''
        if (text.trim().length === 0 || abortRef.current !== null || !historyReadyRef.current) return
        historyTouchedRef.current = true
        const controller = new AbortController()
        abortRef.current = controller
        abortIntentRef.current = null
        const id = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        stickRef.current = true
        setActiveId(id)
        setAnnouncement('')
        setDraft('')
        setItems((previous) => [...previous, {
          id, source: text, translation: '', createdAt: Date.now(), status: 'streaming',
          from: sourceCode, to: targetCode,
        }])
        try {
          const response = await fetch(apiUrl('translate'), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body: JSON.stringify({ text, from: sourceCode, to: targetCode }),
            signal: controller.signal,
          })
          if (!response.ok || response.body === null) {
            let message = 'Translation failed. Try again.'
            try {
              const failure = await response.json()
              if (failure && typeof failure.message === 'string') message = failure.message
            } catch {
              // Keep the generic message for non-JSON failures.
            }
            throw new Error(message)
          }
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          let completed = false
          while (!completed) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            let newline = buffer.indexOf('\n')
            while (newline !== -1) {
              const line = buffer.slice(0, newline).trim()
              buffer = buffer.slice(newline + 1)
              newline = buffer.indexOf('\n')
              if (line === '') continue
              let event
              try {
                event = JSON.parse(line)
              } catch {
                continue
              }
              if (event.type === 'delta' && typeof event.text === 'string') {
                const delta = event.text
                if (mountedRef.current) {
                  setItems((previous) => previous.map((item) => (
                    item.id === id ? { ...item, translation: item.translation + delta } : item
                  )))
                }
              } else if (event.type === 'done' && event.exchange) {
                completed = true
                const exchange = event.exchange
                const hasLimit = typeof event.maxHistory === 'number' && event.maxHistory > 0
                const limit = hasLimit ? event.maxHistory : maxHistoryRef.current
                if (mountedRef.current) {
                  if (hasLimit) {
                    maxHistoryRef.current = event.maxHistory
                    setMaxHistory(event.maxHistory)
                  }
                  setItems((previous) => {
                    const next = previous.map((item) => (
                      item.id === id
                        ? {
                            id: exchange.id,
                            source: exchange.source,
                            translation: exchange.translation,
                            createdAt: exchange.createdAt,
                            status: 'done',
                            from: typeof exchange.from === 'string' ? exchange.from : sourceCode,
                            to: typeof exchange.to === 'string' ? exchange.to : targetCode,
                          }
                        : item
                    ))
                    let overflow = next.filter((item) => item.status === 'done').length - limit
                    if (overflow <= 0) return next
                    return next.filter((item) => {
                      if (item.status !== 'done') return true
                      if (overflow > 0) {
                        overflow -= 1
                        return false
                      }
                      return true
                    })
                  })
                  setAnnouncement('Translation ready.')
                }
              } else if (event.type === 'error') {
                completed = true
                const message = typeof event.message === 'string' && event.message.length > 0
                  ? event.message
                  : 'Translation failed. Try again.'
                throw new Error(message)
              }
            }
          }
          if (!completed) throw new Error('The connection ended before the translation finished.')
        } catch (error) {
          if (controller.signal.aborted) {
            if (abortIntentRef.current === 'stop' && mountedRef.current) {
              setItems((previous) => previous.filter((item) => item.id !== id))
              setDraft((current) => (current === '' ? text : `${text}\n${current}`))
              setAnnouncement('Translation stopped.')
              window.requestAnimationFrame(() => {
                try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
              })
            }
            return
          }
          if (mountedRef.current) {
            const message = error instanceof Error && error.message ? error.message : 'Translation failed. Try again.'
            setItems((previous) => previous.map((item) => (
              item.id === id ? { ...item, status: 'error', error: message } : item
            )))
          }
        } finally {
          if (abortRef.current === controller) abortRef.current = null
          if (mountedRef.current) setActiveId((current) => (current === id ? null : current))
        }
      }, [])

      const retry = useCallback((item) => {
        setItems((previous) => previous.filter((entry) => entry.id !== item.id))
        setAnnouncement('')
        window.requestAnimationFrame(() => {
          try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
        })
        void send(item.source, item.from ?? DEFAULT_FROM, item.to ?? DEFAULT_TO)
      }, [send])

      const finishPicker = useCallback((side) => {
        setPickerSide(null)
        window.requestAnimationFrame(() => {
          const target = side === 'from' ? fromButtonRef.current : toButtonRef.current
          try { target?.focus() } catch { /* The page may have unmounted. */ }
        })
      }, [])

      const openPicker = useCallback((side) => setPickerSide(side), [])

      const chooseLanguage = useCallback((side, language) => {
        if (!language || typeof language.code !== 'string') return
        if (side === 'from') {
          if (language.code === toCode) {
            setFromCode(toCode)
            setToCode(fromCode)
            setAnnouncement(`Languages swapped: ${language.name} \u2192 ${languageName(fromCode)}.`)
          } else {
            setFromCode(language.code)
            setAnnouncement(`Input language: ${language.name}.`)
          }
        } else if (language.code === fromCode) {
          setFromCode(toCode)
          setToCode(fromCode)
          setAnnouncement(`Languages swapped: ${languageName(toCode)} \u2192 ${language.name}.`)
        } else {
          setToCode(language.code)
          setAnnouncement(`Output language: ${language.name}.`)
        }
        finishPicker(side)
      }, [finishPicker, fromCode, languageName, toCode])

      const swapLanguages = useCallback(() => {
        if (fromCode === toCode) return
        const previousFrom = fromCode
        const previousTo = toCode
        setFromCode(previousTo)
        setToCode(previousFrom)
        setAnnouncement(`Languages swapped: ${languageName(previousTo)} \u2192 ${languageName(previousFrom)}.`)
      }, [fromCode, languageName, toCode])

      const stop = useCallback(() => {
        if (abortRef.current === null) return
        abortIntentRef.current = 'stop'
        abortRef.current.abort()
      }, [])

      const clear = useCallback(() => {
        if (abortRef.current !== null) {
          abortIntentRef.current = 'clear'
          abortRef.current.abort()
        }
        historyTouchedRef.current = true
        setItems([])
        setAnnouncement('')
        stickRef.current = true
        window.requestAnimationFrame(() => {
          try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
        })
        fetch(apiUrl('history'), { method: 'DELETE' })
          .then((response) => {
            if (!response.ok) throw new Error('The history could not be cleared.')
          })
          .catch(() => {
            if (!mountedRef.current) return
            setAnnouncement('The history could not be cleared. Reloading the previous history.')
            fetch(apiUrl('history'), { headers: { accept: 'application/json' } })
              .then((response) => (response.ok ? response.json() : null))
              .then((data) => {
                if (!mountedRef.current || !data || data.ok !== true || !Array.isArray(data.history)) return
                setItems(data.history.map((entry) => ({
                  ...entry,
                  status: 'done',
                  from: typeof entry.from === 'string' ? entry.from : DEFAULT_FROM,
                  to: typeof entry.to === 'string' ? entry.to : DEFAULT_TO,
                })))
              })
              .catch(() => {})
          })
      }, [])

      const copy = useCallback(async (item) => {
        try {
          await navigator.clipboard.writeText(item.translation)
          if (!mountedRef.current) return
          setCopiedId(item.id)
          setAnnouncement('Translation copied.')
          if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
          copyTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setCopiedId((current) => (current === item.id ? null : current))
          }, 1600)
        } catch {
          // Clipboard access may be unavailable; the translation stays selectable.
          if (mountedRef.current) setAnnouncement('Copy failed. Select the translation text to copy it.')
        }
      }, [])

      const submit = useCallback(() => {
        if (abortRef.current !== null) return
        void send(draft, fromCode, toCode)
      }, [draft, fromCode, send, toCode])

      const onChange = useCallback((event) => setDraft(event.target.value), [])

      const onKeyDown = useCallback((event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && abortRef.current === null && historyReady) {
          event.preventDefault()
          void send(draft, fromCode, toCode)
        }
      }, [draft, fromCode, historyReady, send, toCode])

      const streaming = activeId !== null
      const canSend = draft.trim().length > 0 && !streaming && historyReady
      const completedCount = items.filter((item) => item.status === 'done').length
      const languageButton = (side, language, ref) => h('div', { className: 'dt-language-wrap' },
        h('button', {
          ref,
          type: 'button',
          className: 'dt-language',
          'aria-haspopup': 'dialog',
          'aria-expanded': pickerSide === side,
          'aria-label': `${side === 'from' ? 'Input' : 'Output'} language: ${language.name}. Click to change.`,
          title: side === 'from' ? 'Change input language' : 'Change output language',
          onClick: () => openPicker(side),
        },
          language.name,
          h('span', { className: 'dt-language-caret', 'aria-hidden': true }, '\u25BE'),
        ),
        pickerSide === side
          ? h(LanguagePicker, {
              side,
              currentCode: side === 'from' ? fromCode : toCode,
              languages: pickerLanguages,
              onChoose: (language) => chooseLanguage(side, language),
              onClose: () => finishPicker(side),
              anchorRef: ref,
              catalogUnavailable: languageCatalogError,
              onRetryLanguages: retryLanguages,
            })
          : null,
      )

      return h('section', { className: 'dt-page', 'aria-label': 'Translator' },
        h('style', null, CSS),
        h('header', { className: 'dt-header' },
          h('div', { className: 'dt-header-title' },
            h('h1', { className: 'dt-title' }, 'Translator'),
            h('div', { className: 'dt-language-pair', role: 'group', 'aria-label': 'Translation languages' },
              languageButton('from', sourceLanguage, fromButtonRef),
              h('button', {
                type: 'button',
                className: 'dt-swap',
                title: 'Swap languages',
                'aria-label': 'Swap input and output languages',
                disabled: fromCode === toCode,
                onClick: swapLanguages,
              }, h('span', { 'aria-hidden': true }, '\u21C4')),
              languageButton('to', targetLanguage, toButtonRef),
            ),
          ),
          items.length > 0
            ? h('div', { className: 'dt-header-actions' },
                h('span', { className: 'dt-count', title: 'Rolling history limit' }, `${completedCount} / ${maxHistory}`),
                h('button', { type: 'button', className: 'dt-clear', onClick: clear }, 'Clear'),
              )
            : null,
        ),
        h('div', { className: 'dt-scroll', ref: scrollRef, onScroll: handleScroll },
          items.length === 0
            ? h(EmptyState, { sourceLanguage, targetLanguage })
            : h('div', { className: 'dt-column', role: 'log', 'aria-label': 'Translations' },
                items.map((item) => h(Exchange, {
                  key: item.id,
                  item,
                  copied: copiedId === item.id,
                  onCopy: copy,
                  onRetry: retry,
                  retryDisabled: streaming,
                  languageName,
                })),
              ),
        ),
        h('div', { className: 'dt-composer-wrap' },
          h('div', { className: 'dt-composer' },
            h('textarea', {
              ref: inputRef,
              className: 'dt-input',
              value: draft,
              onChange,
              onKeyDown,
              dir: 'auto',
              lang: sourceLanguage.code,
              placeholder: `Write in ${sourceLanguage.name}\u2026`,
              rows: 1,
              'aria-label': 'Text to translate',
              spellCheck: false,
              autoFocus: typeof window !== 'undefined' && typeof window.matchMedia === 'function'
                ? window.matchMedia('(pointer: fine)').matches
                : true,
            }),
            streaming
              ? h('button', {
                  type: 'button', className: 'dt-send', 'aria-label': 'Stop translation', title: 'Stop', onClick: stop,
                }, h(StopIcon))
              : h('button', {
                  type: 'button', className: 'dt-send', 'aria-label': 'Translate', title: 'Translate', disabled: !canSend, onClick: submit,
                }, h(SendIcon)),
          ),
          h('p', { className: 'dt-hint' }, streaming
            ? 'Translating\u2026'
            : historyReady
              ? 'Enter to translate \u00B7 Shift+Enter for a new line'
              : 'Loading history\u2026'),
        ),
        h('span', { className: 'dt-sr', role: 'status', 'aria-live': 'polite' }, announcement),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'translator',
          order: 25,
          label: () => 'Translator',
        }, TranslatorIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'translator',
        }, TranslatorPage))
      },
    }
  },
})
