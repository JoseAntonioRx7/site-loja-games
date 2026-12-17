import * as THREE from 'three'

/**
 * Mapas de normais procedurais (sem arquivos): couro granulado, trama de tecido e malha (moletom).
 * Gerados uma vez por tipo e compartilhados.
 */

type Kind = 'leather' | 'weave' | 'knit'
const cache = new Map<Kind, THREE.DataTexture>()

function heightMap(kind: Kind, S: number) {
  const h = new Float32Array(S * S)
  let seed = kind === 'leather' ? 3 : kind === 'weave' ? 11 : 29
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  if (kind === 'leather') {
    for (let i = 0; i < S * S; i++) h[i] = rnd()
    for (let pass = 0; pass < 2; pass++) {
      const src = h.slice()
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          let s = 0
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[((y + dy + S) % S) * S + ((x + dx + S) % S)]
          h[y * S + x] = s / 9
        }
    }
    return { h, k: 900 }
  }
  const cells = kind === 'weave' ? 32 : 24
  const c = S / cells
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const cx = Math.floor(x / c)
      const cy = Math.floor(y / c)
      const fx = (x % c) / c
      const fy = (y % c) / c
      let v: number
      if (kind === 'weave') {
        // Trama tafetá: fios alternados por cima/por baixo
        const over = (cx + cy) % 2 === 0
        v = over ? Math.sin(fx * Math.PI) : Math.sin(fy * Math.PI)
        v = v * 0.8 + rnd() * 0.2
      } else {
        // Malha: laçadas em V empilhadas
        const shift = cy % 2 === 0 ? 0 : 0.5
        const u = (fx + shift) % 1
        v = Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(fy * Math.PI)) + rnd() * 0.12
      }
      h[y * S + x] = v
    }
  return { h, k: kind === 'weave' ? 2.2 : 2.6 }
}

export function normalTexture(kind: Kind, repeat = 1) {
  let t = cache.get(kind)
  if (!t) {
    const S = 256
    const { h, k } = heightMap(kind, S)
    const data = new Uint8Array(S * S * 4)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)]
        const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x]
        const o = (y * S + x) * 4
        data[o] = Math.max(0, Math.min(255, 128 + dx * k * (kind === 'leather' ? 1 : 30)))
        data[o + 1] = Math.max(0, Math.min(255, 128 + dy * k * (kind === 'leather' ? 1 : 30)))
        data[o + 2] = 255
        data[o + 3] = 255
      }
    t = new THREE.DataTexture(data, S, S)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 4
    t.needsUpdate = true
    cache.set(kind, t)
  }
  const c = t.clone()
  c.repeat.set(repeat, repeat)
  c.needsUpdate = true
  return c
}
