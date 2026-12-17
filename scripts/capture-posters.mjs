/**
 * Gera as imagens estáticas a partir dos próprios modelos 3D (sem fotos de terceiros):
 *  - produtos do catálogo (4:5)                         → public/products/*.webp
 *  - quadros da versão sem WebGL / movimento reduzido    → public/posters/*.webp
 *
 * Uso:
 *   1. npm run dev                 (em outro terminal, porta 5177)
 *   2. npm run posters             (usa o Microsoft Edge/Chrome instalado; ou defina BROWSER_CHANNEL)
 *      npm run posters -- mg-m1    (só os arquivos cujo nome contém "mg-m1")
 */
import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = process.env.RENDER_URL ?? 'http://localhost:5177'
const channel = process.env.BROWSER_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome')

const P = [800, 1000] // retrato 4:5 das imagens de produto
const W = [1600, 1000] // quadros largos da versão estática

/** [arquivo, query do estúdio (?render=lab), largura, altura] */
const JOBS = [
  ['products/mg-k1', 'p=kb&cam=-30,34,44&tgt=0,0,0&fov=34', ...P],
  ['products/mg-k1-2', 'p=kb&explode=1&cam=-40,46,62&tgt=0,8,0&fov=36', ...P],
  ['products/mg-k1-signal', 'p=kb&finish=signal&cam=30,32,44&tgt=0,0,0&fov=34', ...P],
  ['products/mg-h1', 'p=hs&cam=-26,26,46&tgt=0,20,0&fov=34', ...P],
  ['products/mg-h1-2', 'p=hs&explode=1&cam=-22,30,62&tgt=0,22,0&fov=38', ...P],
  ['products/mg-c1', 'p=ch&person=0&cam=-190,150,250&tgt=0,68,0&fov=30', ...P],
  ['products/mg-c1-2', 'p=ch&person=0&explode=1&cam=-240,180,320&tgt=0,70,0&fov=30', ...P],
  ['products/mg-m1', 'p=ms&cam=-14,13,20&tgt=0,1.6,0&fov=34', ...P],
  ['products/mg-m1-signal', 'p=ms&finish=signal&cam=16,12,18&tgt=0,1.6,0&fov=34', ...P],
  ['products/mg-pad-xl', 'p=pad&cam=-62,92,112&tgt=0,0,0&fov=34', ...P],
  ['products/mg-cable', 'p=cable&cam=-8,40,34&tgt=-8,0,2&fov=34', ...P],
  ['products/mg-keycaps', 'p=caps&cam=-10,26,26&tgt=0,0.5,0&fov=34', ...P],
  ['products/mg-stand', 'p=stand&cam=-34,24,44&tgt=0,13,1&fov=34', ...P],
  ['posters/keyboard', 'p=kb&cam=-38,30,48&tgt=6,0,0&fov=28', ...W],
  ['posters/headset', 'p=hs&cam=-30,22,62&tgt=8,20,0&fov=30', ...W],
  ['posters/chair', 'p=ch&person=1&cam=-230,130,300&tgt=40,62,0&fov=28', ...W],
  ['posters/final', 'p=ch&person=0&explode=1&cam=-220,140,290&tgt=50,62,0&fov=28', ...W],
]

const only = process.argv.slice(2)
await mkdir(join(ROOT, 'public/products'), { recursive: true })
await mkdir(join(ROOT, 'public/posters'), { recursive: true })
const browser = await chromium.launch({ channel, args: ['--ignore-gpu-blocklist', '--enable-gpu'] })

for (const [name, query, w, h] of JOBS) {
  if (only.length && !only.some((o) => name.includes(o))) continue
  process.stdout.write(`→ ${name} … `)
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  page.on('pageerror', (e) => console.error('\n  erro na página:', e.message))
  await page.goto(`${BASE}/?render=lab&${query}`)
  await page.waitForFunction('window.__renderReady === true', null, { timeout: 120_000 })
  const png = await page.screenshot()
  await sharp(png).webp({ quality: 82, effort: 5 }).toFile(join(ROOT, 'public', `${name}.webp`))
  await page.close()
  console.log('ok')
}
await browser.close()
