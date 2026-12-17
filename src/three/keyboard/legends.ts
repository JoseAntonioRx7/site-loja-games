import * as THREE from 'three'
import { KEYS } from './layout'

/**
 * Atlas das legendas (canvas 2048², grade 10×10). Branco sobre transparente: a cor vem do material,
 * então trocar o acabamento não exige redesenhar. Setas são desenhadas como caminhos (a fonte não traz todas).
 */

const GRID = 10
const SIZE = 2048
const CELL = SIZE / GRID
const FONT = '"IBM Plex Mono", ui-monospace, monospace'

export const LEGENDS = [...new Set(KEYS.map((k) => k.legend).filter(Boolean))]

function drawArrow(g: CanvasRenderingContext2D, cx: number, cy: number, dir: '←' | '↑' | '→' | '↓') {
  const ang = { '→': 0, '↓': Math.PI / 2, '←': Math.PI, '↑': -Math.PI / 2 }[dir]
  g.save()
  g.translate(cx, cy)
  g.rotate(ang)
  g.lineWidth = CELL * 0.045
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(-CELL * 0.14, 0)
  g.lineTo(CELL * 0.14, 0)
  g.moveTo(CELL * 0.04, -CELL * 0.09)
  g.lineTo(CELL * 0.14, 0)
  g.lineTo(CELL * 0.04, CELL * 0.09)
  g.stroke()
  g.restore()
}

let atlas: { texture: THREE.CanvasTexture; cells: Map<string, number> } | null = null

export async function legendAtlas() {
  if (atlas) return atlas
  try {
    await Promise.all([document.fonts.load(`500 80px ${FONT}`), document.fonts.load(`500 40px ${FONT}`)])
  } catch {
    /* fonte de sistema serve */
  }
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.strokeStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const cells = new Map<string, number>()
  LEGENDS.forEach((legend, i) => {
    cells.set(legend, i)
    const cx = (i % GRID) * CELL + CELL / 2
    const cy = Math.floor(i / GRID) * CELL + CELL / 2
    if (legend === '←' || legend === '↑' || legend === '→' || legend === '↓') {
      drawArrow(g, cx, cy, legend)
      return
    }
    const single = legend.length === 1
    let size = single ? CELL * 0.4 : CELL * 0.19
    g.font = `500 ${size}px ${FONT}`
    // Palavras longas encolhem para caber no topo da tecla
    while (g.measureText(legend).width > CELL * 0.62 && size > 10) {
      size -= 2
      g.font = `500 ${size}px ${FONT}`
    }
    g.fillText(legend, cx, cy + (single ? size * 0.04 : 0))
  })
  const texture = new THREE.CanvasTexture(c)
  texture.anisotropy = 8
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  atlas = { texture, cells }
  return atlas
}

/** Retângulo (u0, v0, du, dv) da célula da legenda no atlas, no sistema de UV do three (v para cima). */
export function legendRect(cell: number): [number, number, number, number] {
  if (cell < 0) return [0, 0, 0, 0]
  const col = cell % GRID
  const row = Math.floor(cell / GRID)
  return [col / GRID, 1 - (row + 1) / GRID, 1 / GRID, 1 / GRID]
}
