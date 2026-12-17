import * as THREE from 'three'
import { U } from './layout'

/**
 * Keycap esculpida (perfil cilíndrico, estilo OEM baixo), gerada por loft entre o retângulo arredondado da base
 * e o do topo, com o topo inclinado conforme a fileira e uma concavidade (dish) cilíndrica.
 *
 * Atributos extras: `aTop` (1 no topo, onde vai a legenda) e `uv` do topo em unidades de 1u, centrado
 * (a legenda fica no quadrado central mesmo em teclas largas).
 */

/** Altura (cm) e inclinação do topo (graus, positivo = desce em direção ao usuário) por fileira. */
const ROW_PROFILE: [number, number][] = [
  [1.12, 8],
  [1.08, 6],
  [0.98, 3],
  [0.92, 0],
  [0.97, -3],
  [0.97, -5],
]

const GAP = 0.105
const CORNER = 5 // pontos por canto

function roundedRect(w: number, d: number, r: number): [number, number][] {
  const pts: [number, number][] = []
  const hw = w / 2 - r
  const hd = d / 2 - r
  const corners: [number, number, number][] = [
    [hw, hd, 0],
    [-hw, hd, Math.PI / 2],
    [-hw, -hd, Math.PI],
    [hw, -hd, (3 * Math.PI) / 2],
  ]
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i <= CORNER; i++) {
      const a = a0 + (i / CORNER) * (Math.PI / 2)
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
    }
  }
  return pts
}

const cache = new Map<string, THREE.BufferGeometry>()

export function keycapGeometry(widthU: number, row: number): THREE.BufferGeometry {
  const key = `${widthU}:${row}`
  const hit = cache.get(key)
  if (hit) return hit

  const [h, tiltDeg] = ROW_PROFILE[row]
  const tilt = Math.tan(THREE.MathUtils.degToRad(tiltDeg))
  const wb = widthU * U - GAP
  const db = U - GAP
  const wt = wb - 0.52
  const dt = db - 0.5
  const space = widthU > 3
  const dishDepth = space ? 0.03 : 0.07

  const topY = (x: number, z: number) => {
    const nx = Math.min(1, Math.abs(x) / (wt / 2))
    return h - z * tilt - dishDepth * (1 - nx * nx)
  }

  const positions: number[] = []
  const uvs: number[] = []
  const tops: number[] = []
  const index: number[] = []

  // Paredes: seções da base ao topo; a penúltima já fica perto do topo (aresta arredondada pela normal suavizada)
  const T = [0, 0.3, 0.6, 0.85, 0.96, 1]
  const base = roundedRect(wb, db, 0.12)
  const top = roundedRect(wt, dt, 0.24)
  const P = base.length
  for (const t of T) {
    const e = 1 - Math.pow(1 - t, 1.35)
    for (let i = 0; i < P; i++) {
      const x = THREE.MathUtils.lerp(base[i][0], top[i][0], e)
      const z = THREE.MathUtils.lerp(base[i][1], top[i][1], e)
      // A altura do topo varia com a inclinação; a borda do topo sobe um pouco acima do dish
      const yTop = h - top[i][1] * tilt
      positions.push(x, t * yTop * (t < 1 ? 1 : 1), z)
      uvs.push(0, 0)
      tops.push(0)
    }
  }
  for (let s = 0; s < T.length - 1; s++) {
    for (let i = 0; i < P; i++) {
      const a = s * P + i
      const b = s * P + ((i + 1) % P)
      const c = (s + 1) * P + i
      const d = (s + 1) * P + ((i + 1) % P)
      index.push(a, c, b, b, c, d)
    }
  }

  // Topo: anéis do contorno até o centro, seguindo a concavidade
  const RINGS = 7
  const ringStart = positions.length / 3
  for (let k = 1; k <= RINGS; k++) {
    const f = 1 - k / (RINGS + 0.0001)
    const s = 0.97 * f + 0.0 * (1 - f)
    for (let i = 0; i < P; i++) {
      const x = top[i][0] * s
      const z = top[i][1] * s
      positions.push(x, topY(x, z), z)
      uvs.push(0.5 + x / dt, 0.5 - z / dt)
      tops.push(1)
    }
  }
  const center = positions.length / 3
  positions.push(0, topY(0, 0), 0)
  uvs.push(0.5, 0.5)
  tops.push(1)
  // Liga o último anel das paredes ao primeiro anel do topo
  const lastWall = (T.length - 1) * P
  for (let i = 0; i < P; i++) {
    const a = lastWall + i
    const b = lastWall + ((i + 1) % P)
    const c = ringStart + i
    const d = ringStart + ((i + 1) % P)
    index.push(a, c, b, b, c, d)
  }
  for (let k = 0; k < RINGS - 1; k++) {
    for (let i = 0; i < P; i++) {
      const a = ringStart + k * P + i
      const b = ringStart + k * P + ((i + 1) % P)
      const c = ringStart + (k + 1) * P + i
      const d = ringStart + (k + 1) * P + ((i + 1) % P)
      index.push(a, c, b, b, c, d)
    }
  }
  const lastRing = ringStart + (RINGS - 1) * P
  for (let i = 0; i < P; i++) index.push(lastRing + i, center, lastRing + ((i + 1) % P))

  // Fundo fechado (visto na vista explodida por baixo)
  const bottomCenter = positions.length / 3
  positions.push(0, 0, 0)
  uvs.push(0, 0)
  tops.push(0)
  for (let i = 0; i < P; i++) index.push(i, (i + 1) % P, bottomCenter)

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(tops, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  cache.set(key, g)
  return g
}

export const KEYCAP_HEIGHT = (row: number) => ROW_PROFILE[row][0]
