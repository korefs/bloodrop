import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localize, preferredLanguage } from '../receiver/web/languages.js'

test('select the first supported language, including regional variants', () => {
  assert.equal(preferredLanguage(['fr', 'pt-PT']), 'pt-BR')
  assert.equal(preferredLanguage(['es-MX', 'en']), 'es')
  assert.equal(preferredLanguage(['zh-Hans-CN']), 'zh-CN')
  assert.equal(preferredLanguage(['fr']), 'en')
})

const screens = [
  ['noLink', '', 'missing'],
  ['receive', '', 'loading'],
  ['receive', 'start', 'waiting'],
  ['receiving', 'cancel', 'searching'],
  ['receiving', 'cancel', 'downloading'],
  ['received', 'save', 'done'],
  ['failed', 'retry', 'lost'],
  ['failed', 'retry', 'noRoom'],
  ['failed', 'retry', 'corrupt'],
  ['unsupported', '', 'upgrade']
]

for (const language of ['en', 'pt-BR', 'es', 'zh-CN']) {
  test(`all receiver states have labels in ${language}`, () => {
    for (const [title, button, message] of screens) {
      const t = localize(language, { title, button, message, percent: 50, bytes: 1536, speed: 1024 })
      assert.ok(t.language && t.progress && t.footer && t.title && t.detail)
      assert.equal(Boolean(t.button), Boolean(button))
      assert.doesNotMatch(t.detail, /[{}]|undefined/)
      if (message === 'downloading') {
        assert.ok(t.detail.includes('50%') && t.detail.includes('1 KB/s'))
        assert.ok(t.detail.includes(['en', 'zh-CN'].includes(language) ? '1.5 KB' : '1,5 KB'))
      }
    }
  })
}
