// Renders SVG files to PNG with headless Chrome so you can look at the result.
// Usage: node render.mjs <file.svg> [more.svg ...] [--scale 2]
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
const at = args.indexOf('--scale')
const scale = at >= 0 ? Number(args.splice(at, 2)[1]) : 2
const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && fs.existsSync(p))
if (!CHROME) {
  console.error('No Chrome found; set CHROME=/path/to/chrome, or open the SVG in a browser.')
  process.exit(1)
}

for (const file of args) {
  const svg = fs.readFileSync(file, 'utf8')
  const w = Number(svg.match(/width="([\d.]+)"/)?.[1] ?? 200)
  const h = Number(svg.match(/height="([\d.]+)"/)?.[1] ?? 200)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'isoline-'))
  const html = path.join(dir, 'page.html')
  fs.writeFileSync(
    html,
    `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${w * scale}px;height:${h * scale}px}</style>${svg}`,
  )
  const out = file.replace(/\.svg$/, '.png')
  execFileSync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${Math.ceil(w * scale)},${Math.ceil(h * scale)}`,
    `--screenshot=${path.resolve(out)}`,
    `file://${html}`,
  ], { stdio: 'ignore' })
  console.log(out)
}
