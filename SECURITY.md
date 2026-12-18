# Security policy

## Supported versions

Security fixes are provided for the latest release on the main branch.

## Reporting a vulnerability

Please report suspected security issues privately through the repository's **Security** tab using **Report a vulnerability**. Do not open a public issue containing translated text, provider credentials, session data or other private data.

## Design boundary

Translator has no runtime dependencies. It sends the submitted text to the active default model provider through DSH's LLM service and keeps completed exchanges only in Host process memory. It does not write history to disk, store API keys or touch Session logs. Its Host routes require the authenticated owner principal; non-owner Peers receive 403. Do not add a route that bypasses that boundary. Changes that add persistence, network destinations other than the configured model call, dependency-based execution or access to unrelated session content are out of scope.
