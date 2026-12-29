import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n')
const pkg = JSON.parse(read('package.json'))
const REPO = 'TheStreamCode/dsh-translator'

assert.equal(pkg.name, '@thestreamcode/dsh-translator')
assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
assert.equal(pkg.type, 'module')
assert.equal(pkg.license, 'MIT')
assert.notEqual(pkg.private, true, 'publishable package')
assert.equal(pkg.engines?.dsh, '^0.4.0-rc.1')
assert.equal(pkg.engines?.node, '>=24')
assert.equal(pkg.publishConfig?.access, 'public')
assert.equal(pkg.repository?.url, `git+https://github.com/${REPO}.git`)
assert.equal(pkg.bugs?.url, `https://github.com/${REPO}/issues`)
assert.equal(pkg.homepage, `https://github.com/${REPO}#readme`)
assert.equal(pkg.scripts?.test, 'node --test')
assert.equal(pkg.scripts?.check, 'node scripts/check.mjs')
assert.equal(pkg.scripts?.validate, 'node scripts/check.mjs && node --test')
assert.equal('dependencies' in pkg, false, 'no runtime dependencies')
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
assert.equal(pkg.dsh?.client?.platform, 'web')
assert.equal(pkg.dsh?.client?.immediately, undefined, 'client bundle is not stage-one prefetched')
assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-renderer'))
assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-layout'))
assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar'))

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (subpath.includes('*')) {
    const dir = path.dirname(target)
    assert.ok(existsSync(path.join(ROOT, dir)), `export directory ${dir}`)
    assert.ok(readdirSync(path.join(ROOT, dir)).some((name) => name.endsWith('.json')), `export files in ${dir}`)
  } else {
    assert.ok(existsSync(path.join(ROOT, target)), `export ${subpath} -> ${target}`)
  }
}

const localeIds = ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
const requiredFiles = [
  'index.js', 'client.js', 'lib/languages.js', 'cordis.patch.yml', 'icon.svg', 'locale/en.json',
  ...localeIds.filter((id) => id !== 'en').map((id) => `locale/${id}.json`),
  'README.md', 'LICENSE', 'CONTRIBUTING.md', 'SECURITY.md', 'CHANGELOG.md',
  'CODE_OF_CONDUCT.md', 'SUPPORT.md', 'AGENTS.md', 'TRADEMARKS.md', '.editorconfig', 'docs/REFERENCE.md',
  'scripts/check.mjs', 'tests/client.test.mjs', 'tests/client-state.test.mjs', 'tests/host.test.mjs',
  'tests/host-edge.test.mjs',
  '.github/CODEOWNERS', '.github/FUNDING.yml', '.github/workflows/publish.yml',
  '.github/workflows/ci.yml', '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/feature_request.yml', '.github/PULL_REQUEST_TEMPLATE.md',
]
for (const file of requiredFiles) assert.ok(existsSync(path.join(ROOT, file)), `required file ${file}`)
assert.ok(pkg.files.includes('.github'), 'npm tarball includes the check fixtures under .github')
for (const entry of pkg.files) {
  if (entry.includes('*')) {
    const dir = path.dirname(entry)
    assert.ok(existsSync(path.join(ROOT, dir)), `packaged directory ${dir}`)
    assert.ok(readdirSync(path.join(ROOT, dir)).length > 0, `packaged directory ${dir} is not empty`)
  } else {
    assert.ok(existsSync(path.join(ROOT, entry)), `packaged entry ${entry}`)
  }
}

for (const file of ['index.js', 'client.js', 'scripts/check.mjs', ...readdirSync(path.join(ROOT, 'tests')).map((name) => `tests/${name}`)]) {
  const check = spawnSync(process.execPath, ['--check', path.join(ROOT, file)], { encoding: 'utf8' })
  assert.equal(check.status, 0, `${file} syntax: ${check.stderr}`)
}

const patch = read('cordis.patch.yml')
assert.match(patch, /^- insert:\s*$/m)
assert.match(patch, /^\s+- id: dsh-translator\s*$/m)
assert.match(patch, /^\s+name: '@thestreamcode\/dsh-translator'\s*$/m)
assert.match(patch, /^\s+maxHistory: 20\s*$/m)
assert.match(patch, /^\s+maxTextChars: 20000\s*$/m)

const client = read('client.js')
assert.equal((client.match(/window\.__ModuleLoader__\.load\(/g) ?? []).length, 1)
assert.ok(client.includes("id: '@thestreamcode/dsh-translator'"))
assert.ok(client.includes("name: 'sidebar.panellist'"))
assert.ok(client.includes("name: 'main'"))
assert.ok(!/from ['"]@deepseek-ai\//.test(client), 'no direct Harness package imports')

const languageModule = await import(pathToFileURL(path.join(ROOT, 'lib/languages.js')).href)
assert.equal(languageModule.DEFAULT_SOURCE_LANGUAGE, 'zh')
assert.equal(languageModule.DEFAULT_TARGET_LANGUAGE, 'en')
assert.equal(languageModule.LANGUAGES.length, 187, 'language catalog covers ISO 639-1 and common extras')
assert.equal(languageModule.getLanguage('zh')?.name, 'Chinese')
assert.equal(languageModule.getLanguage('en')?.name, 'English')
assert.equal(languageModule.getLanguage('tl')?.name, 'Tagalog')
assert.equal(languageModule.getLanguage('fil')?.name, 'Filipino')
assert.equal(languageModule.getLanguage('yue')?.name, 'Cantonese')
assert.equal(new Set(languageModule.LANGUAGES.map((language) => language.code)).size, languageModule.LANGUAGES.length)
assert.ok(client.includes("const DEFAULT_FROM = 'zh'"))
assert.ok(client.includes("const DEFAULT_TO = 'en'"))
assert.ok(client.includes("const LOCALE_NS = 'dsh-translator'"))
assert.ok(client.includes("inject: ['slots', 'locale']"))
assert.ok(client.includes('ctx.locale.register(LOCALE_NS, MESSAGES)'))
assert.ok(client.includes('locale: LOCALE_NS'))
assert.ok(client.includes('LanguagePicker'))
assert.ok(client.includes("onKeyDown") && client.includes("event.key === 'Tab'"))
assert.ok(client.includes("dir: 'auto'"))

const locale = JSON.parse(read('locale/en.json')).meta
assert.equal(locale.title, 'Translator')
assert.ok(locale.description.length > 40, 'plugin display description is present')
for (const id of localeIds) {
  const meta = JSON.parse(read(`locale/${id}.json`)).meta
  assert.equal(typeof meta.title, 'string', `locale/${id}.json title`)
  assert.ok(meta.title.length > 0, `locale/${id}.json title is not empty`)
  assert.equal(typeof meta.description, 'string', `locale/${id}.json description`)
  assert.ok(meta.description.length > 40, `locale/${id}.json description is present`)
}

const readme = read('README.md')
assert.match(readme, /^\[!\[CI\]\(https:\/\/github\.com\/TheStreamCode\/dsh-translator\/actions\/workflows\/ci\.yml\/badge\.svg\?branch=main\)\]\(https:\/\/github\.com\/TheStreamCode\/dsh-translator\/actions\/workflows\/ci\.yml\)$/m)
assert.match(readme, /^\[!\[License: MIT\]\(https:\/\/img\.shields\.io\/badge\/license-MIT-4d6bfe\.svg\)\]\(LICENSE\)$/m)
for (const link of ['CONTRIBUTING.md', 'CHANGELOG.md', 'SECURITY.md']) assert.ok(readme.includes(link), `README links ${link}`)
assert.match(readme, /unofficial community plugin/i)
assert.match(readme, /^\[!\[npm\]\(https:\/\/img\.shields\.io\/npm\/v\/@thestreamcode\/dsh-translator\)\]\(https:\/\/www\.npmjs\.com\/package\/@thestreamcode\/dsh-translator\)$/m)
for (const heading of ['Install', 'Quick start', 'Features', 'Requirements and compatibility', 'Configuration', 'Privacy and security', 'Troubleshooting', 'Development', 'Support', 'Contributing', 'License']) {
  assert.ok(readme.includes(`## ${heading}`), `README section: ${heading}`)
}
assert.ok(readme.includes('docs/REFERENCE.md'), 'README links the detailed reference')
assert.ok(readme.includes('Maintained by Michael Gasperini (Mikesoft).'), 'README maintainer footer')
const readmeWords = readme.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length
assert.ok(readmeWords <= 1200, `README length ${readmeWords} words within the 1200-word plugin limit`)
assert.equal(read('.github/CODEOWNERS').trim(), '* @TheStreamCode')
for (const file of ['CODE_OF_CONDUCT.md', 'SUPPORT.md', 'AGENTS.md', 'TRADEMARKS.md', 'docs/REFERENCE.md']) assert.ok(read(file).trim().length > 0, `${file} is not empty`)

const workflow = read('.github/workflows/ci.yml')
assert.match(workflow, /permissions:\s*\n\s+contents: read/)
assert.match(workflow, /node scripts\/check\.mjs/)
assert.match(workflow, /node --test/)

const license = read('LICENSE')
assert.match(license, /^MIT License\n\nCopyright \(c\) 2026 Michael Gasperini \(Mikesoft\)\n/)

console.log(`Manifest OK: ${pkg.name}@${pkg.version}, DSH ${pkg.engines.dsh}`)
console.log(`Checked ${requiredFiles.length} required files and ${pkg.files.length} package entries.`)
