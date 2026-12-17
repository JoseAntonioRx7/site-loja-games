import * as THREE from 'three'

/**
 * Ambiente de estúdio gerado por código (HDR, equiretangular). Nenhum arquivo externo.
 *
 * Fundo preto com faixas de luz estreitas: o contraste entre faixas claras e áreas pretas é o que
 * faz o alumínio anodizado e o plástico parecerem reais. Ilumina a cena inteira (scene.environment).
 */

interface Softbox {
  /** Direção do centro (azimute em graus a partir de +X, elevação em graus). */
  az: number
  el: number
  /** Meia largura / meia altura (em tangente do ângulo). */
  w: number
  h: number
  intensity: number
  color: string
  /** Suavidade da borda (0 = dura). */
  soft?: number
}

/**
 * Estúdio de hardware: teto grande e suave, faixas laterais estreitas (recorte nas arestas do alumínio),
 * contraluz frio e um rebatedor âmbar baixo — o único acento de cor da marca.
 */
const LIGHTS: Softbox[] = [
  { az: 100, el: 72, w: 1.1, h: 0.8, intensity: 1.5, color: '#f4f6f8', soft: 0.4 },
  { az: 190, el: 20, w: 0.45, h: 0.5, intensity: 3.0, color: '#fff4e8', soft: 0.25 },
  { az: 15, el: 24, w: 0.38, h: 0.42, intensity: 1.8, color: '#eef3f8', soft: 0.22 },
  { az: 285, el: 30, w: 0.9, h: 0.06, intensity: 5.5, color: '#dfe8f2', soft: 0.05 },
  { az: 150, el: 14, w: 0.03, h: 1.0, intensity: 8, color: '#ffffff', soft: 0.015 },
  { az: 50, el: 14, w: 0.028, h: 1.0, intensity: 6, color: '#f2f6fa', soft: 0.015 },
  { az: 230, el: 6, w: 0.5, h: 0.08, intensity: 2.4, color: '#d77b35', soft: 0.12 },
  { az: 120, el: -12, w: 0.9, h: 0.14, intensity: 0.5, color: '#e9edf2', soft: 0.2 },
  { az: 80, el: 40, w: 0.03, h: 0.03, intensity: 30, color: '#ffffff', soft: 0.02 },
  { az: 200, el: 50, w: 0.03, h: 0.03, intensity: 24, color: '#ffffff', soft: 0.02 },
]

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

let cached: THREE.DataTexture | null = null

export function studioEnvironment(width = 1024): THREE.DataTexture {
  if (cached) return cached
  const W = width
  const H = width / 2
  const data = new Uint16Array(W * H * 4)
  const lights = LIGHTS.map((l) => {
    const az = THREE.MathUtils.degToRad(l.az)
    const el = THREE.MathUtils.degToRad(l.el)
    const c = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
    const r = new THREE.Vector3(0, 1, 0).cross(c).normalize()
    const u = c.clone().cross(r).normalize()
    return { ...l, c, r, u, col: new THREE.Color(l.color) }
  })
  const d = new THREE.Vector3()
  for (let j = 0; j < H; j++) {
    const theta = ((j + 0.5) / H - 0.5) * Math.PI
    for (let i = 0; i < W; i++) {
      const phi = ((i + 0.5) / W - 0.5) * Math.PI * 2
      d.set(Math.cos(theta) * Math.cos(phi), Math.sin(theta), Math.cos(theta) * Math.sin(phi))
      // Base: preto com um leve degradê quente para cima e chão quase preto
      const up = d.y * 0.5 + 0.5
      let r = 0.004 + 0.016 * up * up
      let g = 0.0045 + 0.018 * up * up
      let b = 0.005 + 0.021 * up * up
      for (const l of lights) {
        const z = d.dot(l.c)
        if (z <= 0) continue
        const x = Math.abs(d.dot(l.r) / z)
        const y = Math.abs(d.dot(l.u) / z)
        const s = l.soft ?? 0.05
        const k = (1 - smooth(l.w - s, l.w + s, x)) * (1 - smooth(l.h - s, l.h + s, y))
        if (k <= 0) continue
        r += l.col.r * l.intensity * k
        g += l.col.g * l.intensity * k
        b += l.col.b * l.intensity * k
      }
      const o = (j * W + i) * 4
      data[o] = THREE.DataUtils.toHalfFloat(r)
      data[o + 1] = THREE.DataUtils.toHalfFloat(g)
      data[o + 2] = THREE.DataUtils.toHalfFloat(b)
      data[o + 3] = THREE.DataUtils.toHalfFloat(1)
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.LinearSRGBColorSpace
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearFilter
  tex.wrapS = THREE.RepeatWrapping
  tex.generateMipmaps = false
  tex.needsUpdate = true
  cached = tex
  return tex
}
