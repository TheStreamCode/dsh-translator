# Translator reference

Detailed behaviour of Translator: the language catalog, request flow, history, limits and files.
For install, configuration and troubleshooting, see the [README](../README.md).

## At a glance

| | |
| --- | --- |
| Package | `@thestreamcode/dsh-translator` |
| Type | DeepSeek Harness Host + Client plugin bundle |
| Verified with | DSH `0.3.0-rc.4` Desktop on Windows 11 |
| Languages | 187 selectable languages: every ISO 639-1 code plus Cantonese, Filipino and Chinese (Traditional) |
| Interface locales | Follows DSH: English, Chinese, Japanese, Spanish, French, German, Russian, Portuguese |
| Default pair | Chinese (`zh`) to English (`en`) |
| Runtime dependencies | None |
| Storage | Host process memory only |

## Usage

1. Open **Translator** from the sidebar; a dedicated page fills the main area.
2. The header shows the input language and output language as two clickable names, for example **Chinese** and **English**. Click either name to open a searchable language list. Type to filter, use the arrow keys and Enter to pick, or click a language. Choose two different languages and press the swap button to reverse the direction.
3. Type in the selected input language and press **Enter** (Shift+Enter inserts a line break).
4. The translation streams into the page. **Stop** cancels the model request and puts the text back in the composer. **Copy** copies a finished translation. **Try again** retries a failed one.
5. **Clear** empties the rolling history.

Choosing the language that is already on the other side swaps the pair automatically. Each history entry shows the language direction that produced it. The page, picker, buttons, announcements and inline errors follow the interface language selected in DSH Settings; the language names themselves come from the English catalog.

## Supported languages

The language catalog contains every ISO 639-1 language plus three common extras: Cantonese (`yue`), Filipino (`fil`) and Chinese (Traditional) (`zh-TW`). English association names come from `Intl.DisplayNames`; `tw` is shown as Twi and `tl` as Tagalog so no two entries share a label. Names are sorted alphabetically in the picker and can be filtered by name or code. The names are not translated when the interface locale changes.

## How it works

- The Host half registers four authenticated, owner-only routes under `/api/dsh-translator` through `ctx.webServer`: `GET /languages` returns the catalog and defaults, `POST /translate` streams NDJSON, `GET /history` reads the rolling history, and `DELETE /history` clears it. Non-owner Peers receive 403.
- Each translation request includes the source language code (`from`) and target language code (`to`), both validated against the catalog. The instruction is built for that pair and tells the model to translate into the target while preserving meaning, structure and code. If the text is clearly in another language, the model translates from what it sees instead of refusing; if it is already in the target language it returns it unchanged.
- Each request calls `ctx.llm.prepareCall` + `stream` with a single user message and the pair-specific instruction. Provider and model come from `ctx.agentDefaultModel.currentSelection()` (the active default chat model). The plugin negotiates the lowest reasoning effort the model advertises so translations stay fast.
- An opaque per-process routing id is passed as the request's `sessionId` so providers such as OpenCode Go can set their session-affinity header. It is not a DSH Session and nothing is stored against it.
- The Browser half registers one icon in `sidebar.panellist` and one page in `main`, both under the id `translator`. It uses only the host theme tokens and the React module provided by the client module loader.
- Visible client copy is registered as the `dsh-translator` namespace through `ctx.locale` for the eight interface locales shipped by DSH. The page slot declares that namespace and re-renders when the locale changes; bundle metadata in `locale/*.json` covers the same locales.
- Each message is independent: earlier messages and translations are never sent to the model.

## History

Completed exchanges live in Host process memory in a fixed-capacity ring. Each entry stores its text, translation, time and language direction. When the cap is reached, the oldest exchange is overwritten by the newest. History survives a page refresh while the Host keeps running and disappears on Host restart or plugin unload. Nothing is written to disk or to Session logs.

Each page reads history when it mounts; changes made in another open window, including Clear, are not pushed live. Reload the page to read the current history.

## Limits

- Translation quality depends on the selected model and language pair. Less common languages can be weaker; the picker only offers the curated catalog above.
- A translation is not stored in the Session log, so it is never searchable, exported, or synced as part of a conversation.
- Output is rendered as plain text with preserved whitespace and line breaks.
- Model requests can fail or time out; the page shows an inline error with **Try again** and keeps the source text.
- `maxTextChars` is measured in UTF-16 code units (the value of JavaScript's string `length`), so an emoji counts as two. The JSON request-body cap scales with `maxTextChars` so escaping cannot reject text that is within the text limit.
- Interface copy follows DSH's locale for the eight shipped interface languages; picker language names stay in English.

## Files

| File | Role |
| --- | --- |
| [`index.js`](../index.js) | Host entry: catalog, translation stream and history routes |
| [`lib/`](../lib) | Language catalog, prompts, configuration and streaming runtime |
| [`client.js`](../client.js) | Translator page, language picker and locale dictionaries |
| [`cordis.patch.yml`](../cordis.patch.yml) | Bundle patch with default configuration |
| [`locale/`](../locale) | Plugin title and description for the eight locales |
| [`scripts/check.mjs`](../scripts/check.mjs) | Manifest, documentation, locales and registration checks |
| [`tests/`](../tests) | Host, edge-case and client tests using only Node built-ins |

## Related projects

Other unofficial DeepSeek Harness projects from the same author:

- [Quick Search](https://github.com/TheStreamCode/dsh-search): free-first web search with optional keyed engines, weather and scholar tools.
- [Memory](https://github.com/TheStreamCode/dsh-memory): curated cross-session memory with automatic prompt recall.
- [Prompt Enhancer](https://github.com/TheStreamCode/dsh-prompt-enhancer): rewrite a composer draft with the chat model or a pinned model.
- [Pod](https://github.com/TheStreamCode/dsh-pod): a local crew of custom expert agents with direct chats and slash-command teams.
- [Muse Code for DeepSeek Harness](https://github.com/TheStreamCode/dsh-muse-code): Meta Muse Code subscription provider and device-code sign-in.
- [Abyssal Whale](https://github.com/TheStreamCode/deepseek-harness-theme-abyssal-whale): an OLED-first static pixel-art theme with whale artwork and cobalt accents.
