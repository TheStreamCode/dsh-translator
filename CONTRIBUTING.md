# Contributing to Translator

Thanks for helping improve Translator. Bug reports, compatibility updates and focused translation-quality fixes are welcome.

## Scope

Translator is a minimal multilingual translation page for DeepSeek Harness. Changes should preserve that scope:

- one translation per standalone message, with no conversation context;
- input and output languages come from the bundled catalog, with Chinese to English as the default pair;
- no accounts, tool calls or permanent storage; history stays in Host memory;
- no runtime dependencies, build step or remote assets beyond the active model call;
- visible client copy stays in the client locale dictionaries and `locale/*.json` for all eight DSH locales;
- no changes to DSH core files or private DOM selectors.

Translation instructions, the page, accessibility, documentation and tests are in scope. The translation uses the active default DSH model; do not add a separate provider integration.

## Development

Use Node.js 24. There is nothing to install.

```sh
node scripts/check.mjs
node --test
```

`npm run validate` runs both. The tests cover the Host routes, configuration and error variants, the model call with mocked responses, locale dictionary consistency and client interaction state. They do not need network access or real credentials. Please also check UI changes in a real DSH client, with the DSH version, operating system and window size in the pull request.

## Pull requests

- Open an issue before larger behaviour changes.
- Keep a pull request focused on one concern.
- Update `CHANGELOG.md` for user-facing changes.
- Screenshots must use neutral, synthetic text and must not include private session data or provider credentials.
- Do not weaken tests or validation to make a change pass.

## Releases

Releases are made from `main`. Update the package version and `CHANGELOG.md`, run `npm run validate`, commit, push, then push the matching `vX.Y.Z` tag. A pushed tag runs `.github/workflows/publish.yml`, which validates the tagged tree and publishes the package to npm through GitHub Actions OIDC trusted publishing. No npm token is stored in the repository. Configure the package's trusted publisher for workflow `publish.yml` in repository `TheStreamCode/dsh-translator`; use `npm trust github` or the package settings on npmjs.com if the workflow filename changes. Never move a published tag or reuse a published version. After npm accepts the version, create the GitHub release. DSH users installed from npm get the new version through the built-in **Versions** section.

## License

By contributing code or documentation, you agree that your contributions are licensed under the [MIT License](LICENSE).
