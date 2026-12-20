# Translator: DeepSeek Harness plugin

[![CI](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@thestreamcode/dsh-translator)](https://www.npmjs.com/package/@thestreamcode/dsh-translator)
[![License: MIT](https://img.shields.io/badge/license-MIT-4d6bfe.svg)](LICENSE)

![Translator cover: a pixel-art whale surrounded by glowing speech bubbles in violet and cyan](assets/cover.webp)

**Translator is an unofficial DeepSeek Harness plugin that adds a minimal multilingual translation page to the Web GUI.** Choose any input and output language from the catalog of 187 languages, type a message, and get a streaming translation from your active default chat model. The default direction is Chinese to English.

It replaces the former translation agent preset: there is no preset, Agent, Session, tool registry or disk persistence.

## At a glance

| | |
| --- | --- |
| Package | `@thestreamcode/dsh-translator` 1.1.2 |
| Distribution | npm (`@thestreamcode/dsh-translator`), with GitHub and release tarball fallbacks |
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

Choosing the language that is already on the other side swaps the pair automatically. Each history entry shows the language direction that produced it.
The page, picker, buttons, announcements and inline errors follow the interface language selected in DSH Settings; the language names themselves come from the English catalog.

## Supported languages

The language catalog contains every ISO 639-1 language plus three common extras: Cantonese (`yue`), Filipino (`fil`) and Chinese (Traditional) (`zh-TW`). English association names come from `Intl.DisplayNames`; `tw` is shown as Twi and `tl` as Tagalog so no two entries share a label. Names are sorted alphabetically in the picker and can be filtered by name or code.
The names are not translated when the interface locale changes.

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

## Configuration

The row `dsh-translator` in `cordis.patch.yml` accepts:

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| `maxHistory` | `20` | 1 to 200 | Maximum completed exchanges kept in the rolling history. |
| `maxTextChars` | `20000` | 100 to 200000 | Maximum source length (UTF-16 code units) per translation request. |

Numbers and numeric strings are accepted. Booleans, arrays and any other non-integer or out-of-range value fall back to the default.

## Requirements and compatibility

- DeepSeek Harness `0.3.0-rc.4` (0.3.x); the package declares `engines.dsh: "^0.3.0-rc.4"`.
- Node.js 24 or newer, as declared by `engines.node`; there are no runtime dependencies.
- Verified in DSH Desktop on Windows 11. Other hosts and platforms have not been verified.
- Translation depends on the active default model route being configured and reachable. The model provider receives the submitted text.

## Install

### From npm (recommended)

1. Open **Plugins** in the DSH sidebar.
2. Choose **Add plugin**.
3. Enter the package name and start the installation:

   ```text
   @thestreamcode/dsh-translator
   ```

4. Keep the installed bundle switched on.

The npm install is the updatable distribution. Opening **Plugins > Translator** asks DSH to check the registry for newer compatible versions; the bundle page has a **Versions** section with **Check again** and **Update**. Update replaces the installed version in place, without a manual uninstall. DSH reports when a reload or restart is needed. This is an on-demand registry check, not a background auto-install. pnpm's configured release-age policy can delay a just-published version; it becomes available when that window passes. The **Translator** entry then appears in the sidebar.

### From source

For local development, pick this folder from disk in **Add plugin**. Local-folder installs are not updatable through the npm **Versions** section, so switch to the npm package for updates. There is no build step or runtime dependency. For a `web` profile the same npm package can be installed from a terminal with `dsh plugin --profile web add @thestreamcode/dsh-translator`.

## Limits

- Translation quality depends on the selected model and language pair. Less common languages can be weaker; the picker only offers the curated catalog above.
- A translation is not stored in the Session log, so it is never searchable, exported, or synced as part of a conversation.
- Output is rendered as plain text with preserved whitespace and line breaks.
- Model requests can fail or time out; the page shows an inline error with **Try again** and keeps the source text.
- `maxTextChars` is measured in UTF-16 code units (the value of JavaScript's string `length`), so an emoji counts as two. The JSON request-body cap scales with `maxTextChars` so escaping cannot reject text that is within the text limit.
- Interface copy follows DSH's locale for the eight shipped interface languages; picker language names stay in English.

## Development

Requires Node.js 24. There are no dependencies; scripts and tests ship in the npm package, so the same checks run from an unpacked release tarball.

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. The checks cover the manifest, docs, the eight locale metadata files, language catalog and client registration; the tests cover language validation, pair-specific prompts, Host routes and error variants, configuration fallbacks, the model call with mocked responses, locale dictionary consistency and the client's interaction state. They do not need network access or real credentials. Please also check UI changes in a real DSH client, with the DSH version, operating system and window size in the pull request.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution scope and checks, [CHANGELOG.md](CHANGELOG.md) for release history and [SECURITY.md](SECURITY.md) for private vulnerability reports.

## More DeepSeek Harness projects by TheStreamCode

Other unofficial projects from the same author:

- [Quick Search](https://github.com/TheStreamCode/dsh-search) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-search)): free-first web search with optional Exa, Tavily, Brave and Baidu Qianfan keys, keyless DuckDuckGo and Bing fallback, weather and scholar tools, and an API-key settings page.
- [Memory](https://github.com/TheStreamCode/dsh-memory) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-memory)): curated cross-session memory with one `memory` tool, automatic prompt recall and a sidebar page for editing notes.
- [Prompt Enhancer](https://github.com/TheStreamCode/dsh-prompt-enhancer) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-prompt-enhancer)): rewrites a composer draft with the chat model or a pinned model, using recent chat context, an editable system prompt and a sidebar page.
- [Pod](https://github.com/TheStreamCode/dsh-pod) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-pod)): a local crew of custom expert agents with direct chats, private memory, opt-in routines, Gaze 3D portraits, slash-command teams and native Agent Teams delegation.
- [Muse Code for DeepSeek Harness](https://github.com/TheStreamCode/dsh-muse-code) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-muse-code)): Meta Muse Code subscription provider and device-code sign-in for DeepSeek Harness.
- [Abyssal Whale](https://github.com/TheStreamCode/deepseek-harness-theme-abyssal-whale) ([npm](https://www.npmjs.com/package/@thestreamcode/dsh-abyssal-whale)): an OLED-first static pixel-art theme with whale artwork and cobalt accents.

## License

[MIT](LICENSE) © 2026 Michael Gasperini.

This is an unofficial community plugin. It is not affiliated with or endorsed by DeepSeek. DeepSeek and DeepSeek Harness are trademarks of their respective owners.

