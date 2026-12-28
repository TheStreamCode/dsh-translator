# Translator: DeepSeek Harness plugin

[![CI](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@thestreamcode/dsh-translator)](https://www.npmjs.com/package/@thestreamcode/dsh-translator)
[![License: MIT](https://img.shields.io/badge/license-MIT-4d6bfe.svg)](LICENSE)

![Translator cover: a pixel-art whale surrounded by glowing speech bubbles in violet and cyan](assets/cover.webp)

**Translator is an unofficial DeepSeek Harness plugin that adds a minimal multilingual translation page to the Web GUI.** Choose any input and output language from a catalog of 187 languages, type a message, and get a streaming translation from your active default chat model. The default direction is Chinese to English.

It replaces the former translation agent preset: there is no preset, Agent, Session, tool registry or disk persistence. It is not affiliated with or endorsed by DeepSeek; see [TRADEMARKS.md](TRADEMARKS.md).

## Install

### From npm (recommended)

1. Open **Plugins** in the DSH sidebar.
2. Choose **Add plugin**.
3. Enter the package name and start the installation:

   ```text
   @thestreamcode/dsh-translator
   ```

4. Keep the installed bundle switched on. The **Translator** entry appears in the sidebar.

Opening **Plugins > Translator** asks DSH to check the registry for newer compatible versions; the bundle page has a **Versions** section with **Check again** and **Update**. Update replaces the installed version in place. This is an on-demand registry check, not a background auto-install. pnpm's configured release-age policy can delay a just-published version; it becomes available when that window passes.

### From source

For local development, pick this folder from disk in **Add plugin**. Local-folder installs are not updatable through the **Versions** section. There is no build step or runtime dependency. For a `web` profile the package can be installed with `dsh plugin --profile web add @thestreamcode/dsh-translator`.

## Quick start

1. Open **Translator** in the sidebar; the page fills the main area.
2. Click either language name in the header to open the searchable picker. Filter by name or code, use the arrow keys and Enter or click a language, and press the swap button to reverse the direction.
3. Type in the selected input language and press **Enter** (Shift+Enter inserts a line break).
4. Watch the streaming translation. **Stop** cancels and returns the text to the composer, **Copy** copies a finished translation, **Try again** retries a failed one and **Clear** empties the rolling history.

## Features

- 187 selectable languages: every ISO 639-1 code plus Cantonese (`yue`), Filipino (`fil`) and Chinese (Traditional) (`zh-TW`). The full catalog, request flow and limits are in [docs/REFERENCE.md](docs/REFERENCE.md).
- Searchable, keyboard-friendly language picker with automatic swap when you choose the language already on the other side.
- Streaming translations from the active default chat model, with Stop, Copy, Try again and Clear controls.
- Pair-specific instructions that preserve meaning, structure and code, and negotiate the lowest reasoning effort the model advertises.
- Each message is independent: earlier messages and translations are never sent to the model.
- Interface text, announcements and errors follow DSH's eight shipped locales; language names come from the English catalog.
- Bounded rolling history in Host process memory with language direction on every entry.
- No runtime dependencies, no telemetry and no files written to disk.

## Requirements and compatibility

- DeepSeek Harness `0.4.0-rc.1` (0.4.x); the package declares `engines.dsh: "^0.4.0-rc.1"`.
- Node.js 24 or newer; there are no runtime dependencies and no build step.
- Verified in DSH `0.4.0-rc.1` Web on Windows 11. Other hosts and platforms have not been verified.
- Translation depends on the active default model route being configured and reachable. The model provider receives the submitted text.

## Configuration

The `dsh-translator` row in `cordis.patch.yml` accepts:

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| `maxHistory` | `20` | 1 to 200 | Maximum completed exchanges kept in the rolling history. |
| `maxTextChars` | `20000` | 100 to 200000 | Maximum source length (UTF-16 code units) per translation request. |

Numbers and numeric strings are accepted. Booleans, arrays and any other non-integer or out-of-range value fall back to the default. Interface copy follows DSH's locale for the eight shipped interface languages (English, Chinese, Japanese, Spanish, French, German, Russian and Portuguese); picker language names stay in English.

## Privacy and security

Completed exchanges live only in Host process memory and disappear on Host restart or plugin unload; nothing is written to disk or to Session logs. The routes under `/api/dsh-translator` are authenticated and owner-only, and non-owner Peers receive 403. The text you submit and the pair-specific instruction are sent to the configured model provider; no telemetry, analytics or external request is added. See [SECURITY.md](SECURITY.md) for private vulnerability reporting.

## Troubleshooting

- **The translation fails or times out.** The page keeps the source text and shows an inline error with **Try again**; confirm the default chat model route is configured and reachable.
- **A language is missing.** The picker offers the curated catalog of 187 languages only; the interface locale does not change language names.
- **History disappeared after a restart.** History is kept in Host process memory only; it survives a page refresh while the Host runs and is cleared by **Clear**, a Host restart or plugin unload.
- **Another open window shows old history.** Each page reads history when it mounts; reload the page to see changes made in another window.
- **A long message is rejected.** `maxTextChars` is measured in UTF-16 code units, so an emoji counts as two; raise the limit within the accepted range or shorten the text.

## Development

Requires Node.js 24. There are no dependencies; scripts and tests ship in the npm package.

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. The checks cover the manifest, documentation, the eight locale metadata files, the language catalog and client registration. The tests cover language validation, pair-specific prompts, Host routes and error variants, configuration fallbacks, the model call with mocked responses, locale dictionary consistency and client interaction state; they need no network access or real credentials.

## Support

Usage questions belong in GitHub Discussions; defects belong in GitHub Issues. See [SUPPORT.md](SUPPORT.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for scope and checks. Release history is in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 Michael Gasperini. This is an unofficial community plugin; see [TRADEMARKS.md](TRADEMARKS.md).

Maintained by Michael Gasperini (Mikesoft).
