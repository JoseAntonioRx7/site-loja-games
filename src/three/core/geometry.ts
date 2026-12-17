import * as THREE from 'three'

/**
 * Geradores de geometria das joias. Unidade: 1 = 10 mm.
 */

export interface RingProfile {
  /** Raio interno (constante: é o tamanho do aro). */
  inner: number
  /** Largura (eixo do dedo, Z) em função do ângulo θ (θ = π/2 é o topo, onde fica a pedra). */
  width: (theta: number) => number
  /** Espessura radial em função de θ. */
  thickness: (theta: number) => number
  /** Expoente da superelipse do perfil (2 = oval, maior = mais "quadrado"). */
  exponent?: number
  /** Abaulamento interno (conforto): 0 = plano. */
  comfort?: number
  segments?: number
  profileSegments?: number
}

/** Aro varrido: perfil em superelipse que varia ao longo da volta (ombros, catedral). */
export function sweptBand(p: RingProfile): THREE.BufferGeometry {
  const N = p.segments ?? 256
  const M = p.profileSegments ?? 40
  const e = p.exponent ?? 2.6
  const comfort = p.comfort ?? 0.25
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2
    const cx = Math.cos(th)
    const cy = Math.sin(th)
    const w = p.width(th) / 2
    const h = p.thickness(th) / 2
    const rc = p.inner + h
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      // Superelipse
      let x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / e) * w
      let y = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / e) * h
      // Face interna um pouco abaulada (anel "comfort fit"), externa mais cheia
      if (y < 0) y *= 1 - comfort * (1 - Math.pow(Math.abs(ca), 2))
      x *= 1
      const r = rc + y
      pos.push(cx * r, cy * r, x)
    }
  }
  for (let i = 0; i < N; i++) {
    const i1 = (i + 1) % N
    for (let j = 0; j < M; j++) {
      const j1 = (j + 1) % M
      const a = i * M + j
      const b = i1 * M + j
      const c = i1 * M + j1
      const d = i * M + j1
      idx.push(a, d, b, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Tubo com raio variável ao longo da curva (garras, elos). Pontas fechadas em calota. */
export function taperedTube(
  curve: THREE.Curve<THREE.Vector3>,
  radius: (t: number) => number,
  tubular = 48,
  radial = 16,
  caps: [boolean, boolean] = [true, true],
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubular, false)
  const pos: number[] = []
  const idx: number[] = []
  const P = new THREE.Vector3()
  const ring = (i: number, center: THREE.Vector3, r: number) => {
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j < radial; j++) {
      const v = (j / radial) * Math.PI * 2
      const s = Math.sin(v)
      const c = -Math.cos(v)
      pos.push(center.x + r * (c * N.x + s * B.x), center.y + r * (c * N.y + s * B.y), center.z + r * (c * N.z + s * B.z))
    }
  }
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular
    curve.getPointAt(t, P)
    ring(i, P, radius(t))
  }
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const j1 = (j + 1) % radial
      const a = i * radial + j
      const b = (i + 1) * radial + j
      const c = (i + 1) * radial + j1
      const d = i * radial + j1
      idx.push(a, b, d, b, c, d)
    }
  }
  // Calotas: anéis decrescentes em direção à ponta
  const addCap = (end: boolean) => {
    const t = end ? 1 : 0
    const i = end ? tubular : 0
    const center = curve.getPointAt(t)
    const tan = curve.getTangentAt(t).multiplyScalar(end ? 1 : -1)
    const r0 = radius(t)
    const steps = 6
    let prevStart = i * radial
    for (let k = 1; k <= steps; k++) {
      const ang = (k / steps) * (Math.PI / 2)
      const c = center.clone().addScaledVector(tan, Math.sin(ang) * r0)
      const start = pos.length / 3
      if (k === steps) {
        pos.push(c.x, c.y, c.z)
        for (let j = 0; j < radial; j++) {
          const j1 = (j + 1) % radial
          if (end) idx.push(prevStart + j, start, prevStart + j1)
          else idx.push(prevStart + j, prevStart + j1, start)
        }
      } else {
        ring(i, c, Math.cos(ang) * r0)
        for (let j = 0; j < radial; j++) {
          const j1 = (j + 1) % radial
          const a = prevStart + j
          const b = start + j
          const cc = start + j1
          const d = prevStart + j1
          if (end) idx.push(a, b, d, b, cc, d)
          else idx.push(a, d, b, b, d, cc)
        }
        prevStart = start
      }
    }
  }
  if (caps[1]) addCap(true)
  if (caps[0]) addCap(false)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Distância angular até o topo do aro (θ = π/2), em radianos, 0..π. */
export const fromTop = (theta: number) => {
  const d = Math.abs(((theta - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
  return d
}
