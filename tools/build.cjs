'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { buildSync, transformSync } = require('esbuild')
const root = path.resolve(__dirname, '..')
process.chdir(root)
const read = file => fs.readFileSync(file, 'utf8')
const out = path.join(root, 'dist')
const assets = path.join(out, 'assets')
for (const dir of [out, assets]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir)
  if (fs.realpathSync(dir) !== dir) throw Error('Invalid output directory ' + dir)
}
const files = new Set()
function emit(data, ext) {
  const id = createHash('sha256').update(data).digest('hex').slice(0, 20) + '.' + ext
  fs.writeFileSync(path.join(assets, id), data)
  files.add(id)
  return '/assets/' + id
}
function bundle(file) {
  const result = buildSync({
    entryPoints: [file], format: 'iife', bundle: true, write: false,
    minify: true, legalComments: 'none', sourcemap: false,
    target: ['chrome95', 'safari16.4', 'firefox113'], charset: 'utf8'
  })
  return emit(result.outputFiles[0].contents, 'js')
}
const media = {}
for (const [ext, names] of Object.entries({
  webp: 'stone tile bark meadow trails flowers aerial sprigs camphor cambium varieties floss craft vellum canopy',
  bin: 'oak temple towers tufts banks light clearance ledges glaze',
  mp3: 'theme'
})) {
  for (const name of names.split(' ')) {
    const bytes = fs.readFileSync('media/' + name + '.' + ext)
    media[name] = { url: emit(bytes, ext), bytes: bytes.length }
  }
}
const slots = {
  COVER: emit(fs.readFileSync('media/cover.webp'), 'webp'),
  BOOT: bundle('ui/boot.js'),
  ENGINE: bundle('src/world.js'),
  CSS: transformSync(read('ui/screen.css'), {loader: 'css', minify: true}).code,
  MANIFEST: JSON.stringify(media),
  PENDANT: read('ui/pendant.svg'),
  RUNNERS: emit(fs.readFileSync('media/runners.webp'), 'webp')
}
const html = read('ui/index.html').replace(/@@(\w+)@@/g, (_, key) => {
  if (!slots[key]) throw Error('Unknown slot ' + key)
  return slots[key]
})
fs.writeFileSync(path.join(out,'index.html'), html)
fs.copyFileSync('ui/_headers', path.join(out, '_headers'))
fs.writeFileSync(path.join(out, 'credits.txt'), read('CREDITS.txt') + '\n' + read('node_modules/three/LICENSE'))
fs.writeFileSync(path.join(out, '404.html'), '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>拉普达</title><a href="/">返回天空之城</a></html>')
// Only prune stale, generated content hashes under the checked asset directory.
for (const file of fs.readdirSync(assets)) {
  if (/^[a-f0-9]{20}\.(bin|js|webp|mp3)$/.test(file) && !files.has(file)) fs.unlinkSync(path.join(assets,file))
}
const size = [...files].reduce((total,file)=>total+fs.statSync(path.join(assets,file)).size, Buffer.byteLength(html))
console.log(files.size + ' immutable assets, ' + (size/1e6).toFixed(2) + ' MB before HTTP compression')
