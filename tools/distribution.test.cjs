'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { dirname, join, resolve } = require('node:path')

const root = resolve(__dirname, '..')
const read = file => readFileSync(resolve(root, file), 'utf8')

test('Both entry points link to the demo and their documentation and images resolve', () => {
  const { homepage } = require('../package.json')
  for (const dir of ['.', 'docs']) {
    for (const name of readdirSync(join(root, dir)).filter(n => n.endsWith('.md'))) {
      const file = join(dir, name)
      const text = read(file)
      if (file === 'README.md' || file === 'README_EN.md') {
        assert.ok(text.includes('](' + homepage + ')'), file + ': missing demo')
        assert.ok(text.includes('](LICENSE)'), file + ': missing license')
      }
      // These guides use inline Markdown links and HTML images for phone layouts.
      for (const [, href] of text.matchAll(/(?:\]\(|<img\s+src=")([^\s")#]+)/g)) {
        if (/^https?:\/\//.test(href)) continue
        const target = resolve(root, dirname(file), decodeURIComponent(href))
        assert.ok(existsSync(target), file + ': missing ' + href)
      }
    }
  }
})

test('The web and standalone builds carry the same complete notices', t => {
  const dir = mkdtempSync(join(tmpdir(), 'laputa-notices-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  execFileSync(process.execPath, ['v2/构建.cjs'], {
    cwd: root, env: { ...process.env, LAPUTA_OUTPUT_DIR: dir }
  })
  const web = read('dist/credits.txt')
  const offline = read(join(dir, '00_拉普达外观.html'))
  for (const file of ['LICENSE', 'CREDITS.txt', 'node_modules/three/LICENSE']) {
    assert.ok(web.includes(read(file).trim()), 'Missing notice in credits.txt: ' + file)
  }
  assert.match(web, /Alexander Holm/)
  assert.match(web, /Arjun Barrett/)
  assert.ok(offline.includes(web), 'Offline export must embed the full credits.txt')
})
