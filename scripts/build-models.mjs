// Gera public/models/chair.glb a partir de blender/build_chair.py (Blender 4.2+ instalado).
// Uso: npm run models   (ou defina BLENDER=/caminho/para/blender)
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const candidates = [
  process.env.BLENDER,
  'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe',
  'C:/Program Files/Blender Foundation/Blender 4.2/blender.exe',
  '/Applications/Blender.app/Contents/MacOS/Blender',
  'blender',
].filter(Boolean)
const blender = candidates.find((c) => c === 'blender' || existsSync(c))
const script = path.join(root, 'blender', 'build_chair.py')
const r = spawnSync(blender, ['-b', '--factory-startup', '--python', script], { stdio: 'inherit' })
process.exit(r.status ?? 1)
