// Renders public/icon.svg into the PNG icons the manifest and iOS need.
const { chromium } = require('playwright')
const { readFileSync } = require('fs')
const path = require('path')
;(async () => {
const svg = readFileSync(path.join(__dirname, '../public/icon.svg'), 'utf8')
const b = await chromium.launch()
const p = await b.newPage()
for (const [size, name, pad] of [[180, 'icon-180.png', 1], [192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [512, 'icon-512-maskable.png', 1]]) {
  await p.setViewportSize({ width: size, height: size })
  const inner = pad ? svg.replace('rx="112"', 'rx="0"') : svg
  await p.setContent(`<html><body style="margin:0;background:transparent">${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`)
  await p.screenshot({ path: path.join(__dirname, '../public', name), omitBackground: !pad })
}
await b.close()
})()
