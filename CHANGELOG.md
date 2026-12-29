# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [1.3.1] - 2026-12-29

### Changed

- Removed the unnecessary `dsh.client.immediately` stage-one prefetch so the client bundle can run under DSH script isolation.
- Added `AGENTS.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `TRADEMARKS.md` and `.editorconfig` to the npm package, so `npm run validate` passes from the unpacked tarball.

## [1.3.0] - 2026-12-28

### Changed

- DSH `0.4.0-rc.1` compatibility: `engines.dsh` is now `^0.4.0-rc.1`; LLM call preparation, reasoning-effort selection, default-model lookup and page slots were revalidated against DSH 0.4. Documentation targets DSH 0.4.
- CI workflows use `actions/checkout@v7` and `actions/setup-node@v7`.

## [1.2.1] - 2026-12-20

### Changed

- The README link to the Abyssal Whale theme now points to its scoped npm package (`@thestreamcode/dsh-abyssal-whale`).

## [1.2.0] - 2026-12-20

### Added

- Client interface copy, announcements and inline errors follow the DSH locale for the eight shipped interface languages (English, Chinese, Japanese, Spanish, French, German, Russian and Portuguese); the plugin metadata files cover the same locales.
- Structured error hints: `/translate` now includes the enforced `limit` for `text-too-long` and the offending `field` for `unknown-language`.

### Fixed

- Configuration values such as booleans or arrays no longer coerce through `Number()`; only numbers and numeric strings are accepted and every other value falls back to the documented default.
- The JSON request-body limit now scales with `maxTextChars`, so fully escaped text at the configured character limit is accepted.
- Enter during IME composition no longer sends a message or selects a language-picker entry; a whitespace-only draft keeps Enter's normal newline behavior.
- Error messages from Host responses and stream events are mapped from their codes on the Client, so they follow the active interface locale.

## [1.1.2] - 2026-12-19

### Added

- Original pixel-art cover artwork at the top of the README (`assets/cover.webp`), included in the npm package.

## [1.1.1] - 2026-12-19

### Changed

- Published from the `v1.1.1` tag by the GitHub Actions trusted-publishing workflow with npm provenance. No functional changes from 1.1.0.

## [1.1.0] - 2026-12-19

### Added

- Searchable language picker in the page header for choosing the input and output languages independently, with a swap control and automatic swap on a clash.
- Catalog of 187 languages: every ISO 639-1 code plus Cantonese, Filipino and Chinese (Traditional).
- `GET /api/dsh-translator/languages` route returning the catalog and default pair.

### Changed

- Translations now use a pair-specific instruction built from the selected language codes and names; the fixed bidirectional English-Italian prompt was removed.
- Default direction is now Chinese (`zh`) to English (`en`). `POST /translate` accepts `from` and `to` and rejects unknown or equal codes.
- History entries record the language pair they were produced in.
- All Host routes accept only the authenticated owner principal; non-owner Peers receive 403.
- The language picker is now keyboard and screen-reader accessible, keeps focus inside its dialog, adapts to narrow viewports, handles right-to-left text, and offers Retry when the language catalog cannot load. Sending is held until initial history loads and a failed clear restores the previous history.
- The package is published as `@thestreamcode/dsh-translator` with public npm metadata, trusted-publish workflow and registry installation documentation.

## [1.0.0] - 2026-12-18

### Added

- Minimal English-Italian translation page in the DSH sidebar, backed by the active default chat model through `ctx.llm`.
- Streaming translations with Stop, Copy, Try again and a rolling 20-message history held in Host memory.
- Authenticated Host routes under `/api/dsh-translator` for streaming translation, reading the history and clearing it.
- Configuration for the rolling-history limit and maximum source text length.
