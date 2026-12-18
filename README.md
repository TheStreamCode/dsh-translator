# Translator: DeepSeek Harness plugin

[![CI](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TheStreamCode/dsh-translator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-4d6bfe.svg)](LICENSE)

**Translator is an unofficial DeepSeek Harness plugin that adds a minimal English-Italian translation page to the Web GUI.** It replaces the former translation agent preset: there is no preset, Agent, Session, tool registry or disk persistence.

## At a glance

| | |
| --- | --- |
| Package | `@local/dsh-translator` 1.0.0 |
| Distribution | Local plugin bundle in this private, pre-release repository; no npm package yet |
| Type | DeepSeek Harness Host + Client plugin bundle |
| Verified with | DSH `0.3.0-rc.3` Desktop on Windows 11 |
| Runtime dependencies | None |
| Storage | Host process memory only |
| Model calls | Active default model provider, through DSH's LLM service |

## Usage

1. Open **Translator** from the sidebar; a dedicated page fills the main area.
2. Type in English or Italian and press **Enter** (Shift+Enter inserts a line break).
3. The translation streams into the page. **Stop** cancels the model request and puts the text back in the composer. **Copy** copies a finished translation. **Try again** retries a failed one.
4. **Clear** empties the rolling history.

## How it works

- The Host half registers authenticated routes under `/api/dsh-translator` through `ctx.webServer`: `POST /translate` streams NDJSON, `GET /history` reads the rolling history, and `DELETE /history` clears it.
- Each request calls `ctx.llm.prepareCall` + `stream` with a single user message and a fixed translation instruction. Provider and model come from `ctx.agentDefaultModel.currentSelection()` (the active default chat model). The plugin negotiates the lowest reasoning effort the model advertises so translations stay fast.
- An opaque per-process routing id is passed as the request's `sessionId` so providers such as OpenCode Go can set their session-affinity header. It is not a DSH Session and nothing is stored against it.
- The Browser half registers one icon in `sidebar.panellist` and one page in `main`, both under the id `translator`. It uses only the host theme tokens and the React module provided by the client module loader.
- Each message is independent: earlier messages and translations are never sent to the model.

## History

Completed exchanges live in Host process memory in a fixed-capacity ring. When the cap is reached, the oldest exchange is overwritten by the newest. History survives a page refresh while the Host keeps running and disappears on Host restart or plugin unload. Nothing is written to disk or to Session logs.

## Configuration

The row `dsh-translator` in `cordis.patch.yml` accepts:

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| `maxHistory` | `20` | 1 to 200 | Maximum completed exchanges kept in the rolling history. |
| `maxTextChars` | `20000` | 100 to 200000 | Maximum source characters per translation request. |

Invalid values fall back to the default.

## Requirements and compatibility

- DeepSeek Harness `0.3.0-rc.3` (0.3.x); the package declares `engines.dsh: "^0.3.0-rc.3"`.
- Verified in DSH Desktop on Windows 11. Other hosts and platforms have not been verified.
- Translation depends on the active default model route being configured and reachable. The model provider receives the submitted text.

## Install

Open **Plugins** in DSH, choose **Add plugin**, and pick this folder from disk. When the plugin manager is available in a DSH session, install the bundle from the absolute path of this folder and enable the `dsh-translator` row it creates. Keep the bundle switched on. There is no npm package, dependency or build step. The **Translator** entry then appears in the sidebar.

## Limits

- A translation is not stored in the Session log, so it is never searchable, exported, or synced as part of a conversation.
- Output is rendered as plain text with preserved whitespace and line breaks.
- Model requests can fail or time out; the page shows an inline error with **Try again** and keeps the source text.

## Development

Requires Node.js 24. There is nothing to install.

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. The checks cover the manifest, docs and client registration; the tests cover the Host routes, the model call with mocked responses and the client smoke state. They do not need network access or real credentials. Please also check UI changes in a real DSH client, with the DSH version, operating system and window size in the pull request.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution scope and checks, [CHANGELOG.md](CHANGELOG.md) for release history and [SECURITY.md](SECURITY.md) for private vulnerability reports.

## License

[MIT](LICENSE) © 2026 Michael Gasperini.

This is an unofficial community plugin. It is not affiliated with or endorsed by DeepSeek. DeepSeek and DeepSeek Harness are trademarks of their respective owners.
