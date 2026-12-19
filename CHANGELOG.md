# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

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
