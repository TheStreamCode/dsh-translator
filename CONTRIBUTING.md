# Contributing to Translator

Thanks for helping improve Translator. Bug reports, compatibility updates and focused translation-quality fixes are welcome.

## Scope

Translator is a minimal English-Italian translation page for DeepSeek Harness. Changes should preserve that scope:

- one translation per standalone message, with no conversation context;
- no extra languages, accounts, tool calls or permanent storage;
- no runtime dependencies, build step or remote assets beyond the active model call;
- no changes to DSH core files or private DOM selectors.

Translation instructions, the page, accessibility, documentation and tests are in scope. The translation uses the active default DSH model; do not add a separate provider integration.

## Development

Use Node.js 24. There is nothing to install.

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. The tests cover the Host routes, the model call and the client registration with mocked model responses. They do not need network access or real credentials. Please also check UI changes in a real DSH client, with the DSH version, operating system and window size in the pull request.

## Pull requests

- Open an issue before larger behaviour changes.
- Keep a pull request focused on one concern.
- Update `CHANGELOG.md` for user-facing changes.
- Screenshots must use neutral, synthetic text and must not include private session data or provider credentials.
- Do not weaken tests or validation to make a change pass.

## Releases

The repository is private during preparation. Do not publish a package, push a release tag or change repository visibility without maintainer approval. When a release process is set up, update the version and changelog, run `npm run validate`, then push the release commit and tag.

## License

By contributing code or documentation, you agree that your contributions are licensed under the [MIT License](LICENSE).
