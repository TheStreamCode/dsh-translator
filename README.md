# Translator

A DSH plugin that adds a minimal English-Italian translation page to the Web GUI. It replaces the former translation agent preset: there is no preset, Agent, Session, tool registry, or disk persistence.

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

## Limits

- Translation depends on the active default model route being configured and reachable. The model provider receives the submitted text.
- A translation is not stored in the Session log, so it is never searchable, exported, or synced as part of a conversation.
- Output is rendered as plain text with preserved whitespace and line breaks.

## Install

Requires DeepSeek Harness `0.3.0-rc.3` (0.3.x). Install this directory as a local plugin bundle from **Plugins > Add plugin** (or `dsh plugin --profile <profile> add <path-to-checkout>`) and enable it. The **Translator** entry then appears in the sidebar.

## Development

No dependencies or build step are required. Run the unit and client smoke tests with Node.js 22 or newer:

```sh
npm test
```
