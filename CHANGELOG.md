# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Searchable language picker in the page header for choosing the input and output languages independently, with a swap control and automatic swap on a clash.
- Catalog of 187 languages: every ISO 639-1 code plus Cantonese, Filipino and Chinese (Traditional).
- `GET /api/dsh-translator/languages` route returning the catalog and default pair.

### Changed

- Translations now use a pair-specific instruction built from the selected language codes and names; the fixed bidirectional English-Italian prompt was removed.
- Default direction is now Chinese (`zh`) to English (`en`). `POST /translate` accepts `from` and `to` and rejects unknown or equal codes.
- History entries record the language pair they were produced in.
- All Host routes accept only the authenticated owner principal; non-owner Peers receive 403.

## [1.0.0] - 2026-12-18

### Added

- Minimal English-Italian translation page in the DSH sidebar, backed by the active default chat model through `ctx.llm`.
- Streaming translations with Stop, Copy, Try again and a rolling 20-message history held in Host memory.
- Authenticated Host routes under `/api/dsh-translator` for streaming translation, reading the history and clearing it.
- Configuration for the rolling-history limit and maximum source text length.
