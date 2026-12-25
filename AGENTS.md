# Agent instructions

Repository: dsh-translator
Maintainer: Michael Gasperini (Mikesoft)

Translator is an unofficial DeepSeek Harness plugin that adds a multilingual translation page to
the Web GUI. It uses the active default chat model, streams the translation and keeps a bounded
rolling history in Host process memory. There is no agent preset, Session, tool registry or disk
persistence.

## Layout

- `index.js` - Host entry: language catalog, translation route, history routes.
- `lib/` - language catalog, prompt construction, configuration and streaming runtime.
- `client.js` - Translator page, searchable language picker, sidebar icon and locale dictionaries.
- `docs/REFERENCE.md` - detailed guide: language catalog, request flow, history, limits.
- `scripts/check.mjs` - manifest, docs, locales, catalog and registration checks.
- `tests/` - `node:test` suite; new behavior needs a test.
- `.github/workflows/` - CI and trusted publishing; do not weaken checks or permissions.

## Commands

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. Requires Node.js 24; there are no dependencies to install.

## Constraints

- Keep changes focused; no drive-by refactors and no runtime dependencies.
- Routes under `/api/dsh-translator` are authenticated and owner-only; non-owner Peers receive 403.
- Nothing is written to disk; history stays in Host process memory and never enters Session logs.
- Each translation request sends only the submitted text and pair-specific instruction; earlier
  messages are never sent to the model.
- UI copy follows DSH's eight interface locales; keep dictionaries in parity and metadata in
  `locale/*.json` aligned.
- Tests use mocked model responses; never commit credentials, private text or session data.
- Public documentation, comments and commit messages are in English (US). Releases are tag-driven;
  do not create tags or publish packages. Update `CHANGELOG.md` for user-facing changes.
- Run the checks above before proposing a change.
