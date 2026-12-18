# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-18

### Added

- Minimal English-Italian translation page in the DSH sidebar, backed by the active default chat model through `ctx.llm`.
- Streaming translations with Stop, Copy, Try again and a rolling 20-message history held in Host memory.
- Authenticated Host routes under `/api/dsh-translator` for streaming translation, reading the history and clearing it.
- Configuration for the rolling-history limit and maximum source text length.
