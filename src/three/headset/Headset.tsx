import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { headsetFinish, type HeadsetFinishId } from '../../data/finishes'
import { registerAnchor } from '../core/anchors'

/**
 * Headset over-ear procedural (cm), com a arquitetura real separada em partes nomeadas:
 * headset › headband (frame · suspension) · slider-L/R · yoke-L/R · cup-L/R › (shell · plate · baffle · driver · grille · pad) · mic.
 *
 * Driver: `explode` (0→1) afasta as camadas de cada concha ao longo do eixo do ouvido e ergue o arco.
 */

export interface HeadsetDriver {
  explode: number
  /** 0 = em exposição; 1 = na cabeça (as conchas abrem e o arco se alarga para vestir a figura). */
  wear: number
}

export const createHeadsetDriver = (): HeadsetDriver => ({ explode: 0, wear: 0 })

/** Quanto cada concha se afasta (cm) quando o headset está na cabeça. */
const WEAR_SPREAD = 2.7

/** Centro das conchas e raios do oval (cm). */
const CUP_Y = -4.2
const CUP_X = 7.1
const OVAL_Y = 4.85
const OVAL_Z = 4.05
const BAND_R = 8.75
const BAND_CY = 3.85

// ───────────────────────────── geometria ─────────────────────────────

/** Lathe ao longo do eixo X (a concha olha para +X), com raio normalizado escalado para o oval. */
function ovalLathe(profile: [number, number][], segments = 72, ry = OVAL_Y, rz = OVAL_Z) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    segments,
  )
  g.rotateZ(-Math.PI / 2)
  g.scale(1, ry, rz)
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  const m = mergeVertices(g, 1e-4)
  m.computeVertexNormals()
  g.dispose()
  return m
}

/** Perfil fechado de seção arredondada (almofada), em torno do raio r0 normalizado. */
function cushionProfile(r0: number, half: number, depth: number, n = 10): [number, number][] {
  const pts: [number, number][] = []
  const rr = Math.min(half, depth / 2) * 0.9
  const corners: [number, number, number][] = [
    [r0 + half - rr, depth - rr, 0],
    [r0 - half + rr, depth - rr, Math.PI / 2],
    [r0 - half + rr, rr, Math.PI],
    [r0 + half - rr, rr, (3 * Math.PI) / 2],
  ]
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2)
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr])
    }
  }
  pts.push(pts[0])
  return pts
}

function bandGeometry(radius: number, cy: number, a0: number, a1: number, width: number, thick: number, segs = 96) {
  // Fita em arco no plano XY: seção retangular arredondada (largura em Z, espessura radial)
  const positions: number[] = []
  const index: number[] = []
  const ring: [number, number][] = []
  const rr = Math.min(thick, width) * 0.45
  const hw = width / 2 - rr
  const ht = thick / 2 - rr
  const corners: [number, number, number][] = [
    [ht, hw, 0],
    [-ht, hw, Math.PI / 2],
    [-ht, -hw, Math.PI],
    [ht, -hw, (3 * Math.PI) / 2],
  ]
  for (const [cr, cz, s] of corners) for (let i = 0; i <= 4; i++) ring.push([cr + Math.cos(s + (i / 4) * (Math.PI / 2)) * rr, cz + Math.sin(s + (i / 4) * (Math.PI / 2)) * rr])
  const R = ring.length
  for (let i = 0; i <= segs; i++) {
    const a = a0 + ((a1 - a0) * i) / segs
    const cx = Math.cos(a)
    const sy = Math.sin(a)
    for (const [dr, dz] of ring) positions.push(cx * (radius + dr), cy + sy * (radius + dr), dz)
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < R; j++) {
      const a = i * R + j
      const b = i * R + ((j + 1) % R)
      const c = (i + 1) * R + j
      const d = (i + 1) * R + ((j + 1) % R)
      index.push(a, b, c, b, d, c)
    }
  // Tampas
  for (const [i, flip] of [
    [0, true],
    [segs, false],
  ] as const) {
    const center = positions.length / 3
    const a = a0 + ((a1 - a0) * i) / segs
    positions.push(Math.cos(a) * radius, cy + Math.sin(a) * radius, 0)
    for (let j = 0; j < R; j++) {
      const p = i * R + j
      const q = i * R + ((j + 1) % R)
      if (flip) index.push(center, p, q)
      else index.push(center, q, p)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function leatherNormal() {
  // Granulado fino de couro sintético (mapa de normais gerado por ruído)
  const S = 256
  const data = new Uint8Array(S * S * 4)
  const h = new Float32Array(S * S)
  let seed = 3
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < S * S; i++) h[i] = rnd()
  // Suaviza duas vezes (células de couro)
  for (let pass = 0; pass < 2; pass++)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        let s = 0
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += h[((y + dy + S) % S) * S + ((x + dx + S) % S)]
        h[y * S + x] = s / 9
      }
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)]
      const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x]
      const o = (y * S + x) * 4
      data[o] = 128 + dx * 900
      data[o + 1] = 128 + dy * 900
      data[o + 2] = 255
      data[o + 3] = 255
    }
  const t = new THREE.DataTexture(data, S, S)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

function meshTexture() {
  // Tecido acústico: trama fina (alpha) para a tela sobre o driver
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = '#fff'
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) g.fillRect(x, y, 3, 3)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(10, 10)
  return t
}

function buildGeometries() {
  // Concha externa: domo que vai da placa externa (h=3.0) até a borda onde encaixa a almofada (h=0.3)
  const shellProfile: [number, number][] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const r = 0.74 + 0.27 * Math.sin(t * Math.PI * 0.5)
    const h = 3.0 - t * 2.7 - 0.25 * Math.sin(t * Math.PI)
    shellProfile.push([r, h])
  }
  shellProfile.push([1.0, 0.25], [0.97, 0.2], [0.94, 0.3])
  const shell = ovalLathe(shellProfile)
  // Placa externa (tampa) com chanfro
  const plate = ovalLathe([
    [0.0, 3.5],
    [0.3, 3.46],
    [0.5, 3.36],
    [0.62, 3.24],
    [0.7, 3.16],
    [0.74, 3.0],
    [0.7, 2.96],
  ])
  const ring = ovalLathe(
    [
      [0.655, 3.26],
      [0.69, 3.21],
      [0.69, 3.17],
      [0.655, 3.22],
      [0.655, 3.26],
    ],
    72,
  )
  // Defletor interno (baffle)
  const baffle = ovalLathe([
    [0.0, 0.42],
    [0.92, 0.42],
    [0.94, 0.3],
    [0.92, 0.18],
    [0.0, 0.18],
  ])
  // Driver 50 mm: aro, cone, domo e ímã (circular, não oval)
  const driverRing = new THREE.TorusGeometry(2.55, 0.16, 12, 64)
  driverRing.rotateY(Math.PI / 2)
  const cone = new THREE.LatheGeometry(
    Array.from({ length: 14 }, (_, i) => {
      const t = i / 13
      return new THREE.Vector2(0.75 + t * 1.75, 0.42 * Math.pow(1 - t, 1.6))
    }),
    64,
  )
  cone.rotateZ(-Math.PI / 2)
  const dome = new THREE.SphereGeometry(0.95, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.32)
  dome.rotateZ(Math.PI / 2)
  dome.translate(1.24, 0, 0)
  const magnet = new THREE.CylinderGeometry(1.15, 1.15, 0.7, 40)
  magnet.rotateZ(Math.PI / 2)
  // Almofada (couro sintético) e tela acústica
  const pad = ovalLathe(cushionProfile(0.74, 0.22, 1.75), 72, OVAL_Y * 1.02, OVAL_Z * 1.02)
  pad.translate(-1.75, 0, 0)
  const grille = new THREE.CircleGeometry(1, 48)
  grille.rotateY(-Math.PI / 2)
  grille.scale(1, OVAL_Y * 0.62, OVAL_Z * 0.62)
  // Garfo (yoke): meio toro sobre a concha, no plano YZ
  const yoke = new THREE.TorusGeometry(4.55, 0.3, 14, 48, Math.PI)
  yoke.rotateY(Math.PI / 2)
  yoke.scale(1, 1.22, 1)
  const pin = new THREE.CylinderGeometry(0.42, 0.42, 0.5, 24)
  pin.rotateX(Math.PI / 2)
  // Arco: aço (frame) e faixa de suspensão
  const a0 = Math.asin((CUP_Y + 8.6 - BAND_CY) / BAND_R)
  const frame = bandGeometry(BAND_R, BAND_CY, a0, Math.PI - a0, 2.3, 0.36)
  const suspension = bandGeometry(7.55, 4.45, 0.42, Math.PI - 0.42, 3.4, 0.42)
  const slider = new THREE.BoxGeometry(0.42, 3.6, 1.5)
  // Microfone
  const boomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-CUP_X - 1.6, CUP_Y - 2.8, 2.4),
    new THREE.Vector3(-CUP_X - 1.2, CUP_Y - 5.6, 6.2),
    new THREE.Vector3(-5.2, CUP_Y - 7.2, 9.6),
    new THREE.Vector3(-2.3, CUP_Y - 7.4, 11.0),
  ])
  const boom = new THREE.TubeGeometry(boomCurve, 64, 0.26, 12, false)
  const capsule = new THREE.CapsuleGeometry(0.62, 1.3, 6, 18)
  const tip = boomCurve.getPoint(1)
  const tan = boomCurve.getTangent(1)
  capsule.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan))
  capsule.translate(tip.x + tan.x * 0.8, tip.y + tan.y * 0.8, tip.z + tan.z * 0.8)
  const muteRing = new THREE.TorusGeometry(0.66, 0.07, 8, 32)
  muteRing.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan))
  const mr = boomCurve.getPoint(0.97)
  muteRing.translate(mr.x, mr.y, mr.z)
  return { shell, plate, ring, baffle, driverRing, cone, dome, magnet, pad, grille, yoke, pin, frame, suspension, slider, boom, capsule, muteRing, tip }
}

// ───────────────────────────── componente ─────────────────────────────

export interface HeadsetProps {
  driver: HeadsetDriver
  finish: { current: HeadsetFinishId }
  anchorPrefix?: string
}

const SIDES = [-1, 1] as const

export function Headset({ driver, finish, anchorPrefix = 'hs' }: HeadsetProps) {
  const parts = useRef<Record<string, THREE.Object3D | null>>({})
  const currentFinish = useRef<HeadsetFinishId | null>(null)

  const res = useMemo(() => {
    const geo = buildGeometries()
    const leather = leatherNormal()
    const weave = meshTexture()
    const mats = {
      shell: new THREE.MeshPhysicalMaterial({ color: '#23272c', roughness: 0.45, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.DoubleSide }),
      plate: new THREE.MeshPhysicalMaterial({ color: '#8c959d', metalness: 1, roughness: 0.4, side: THREE.DoubleSide }),
      accent: new THREE.MeshPhysicalMaterial({ color: '#d77b35', metalness: 0.4, roughness: 0.35, emissive: new THREE.Color('#d77b35'), emissiveIntensity: 0.12, side: THREE.DoubleSide }),
      frame: new THREE.MeshPhysicalMaterial({ color: '#8c959d', metalness: 1, roughness: 0.26 }),
      pad: new THREE.MeshPhysicalMaterial({ color: '#1a1c1f', roughness: 0.62, normalMap: leather, normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#6b7078'), side: THREE.DoubleSide }),
      baffle: new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.7, side: THREE.DoubleSide }),
      cone: new THREE.MeshPhysicalMaterial({ color: '#2a2b2d', roughness: 0.8, side: THREE.DoubleSide }),
      dome: new THREE.MeshPhysicalMaterial({ color: '#c9cdd2', metalness: 0.9, roughness: 0.18 }),
      magnet: new THREE.MeshPhysicalMaterial({ color: '#6d737a', metalness: 1, roughness: 0.32 }),
      grille: new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.9, alphaMap: weave, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      foam: new THREE.MeshStandardMaterial({ color: '#141518', roughness: 1 }),
      boom: new THREE.MeshPhysicalMaterial({ color: '#1c1f23', roughness: 0.5 }),
    }
    return { geo, mats, leather, weave }
  }, [])

  useEffect(() => {
    const p = parts.current
    const un: (() => void)[] = []
    const reg = (id: string, name: string, local: [number, number, number]) => {
      const o = p[name]
      if (o) un.push(registerAnchor(`${anchorPrefix}:${id}`, o, local))
    }
    reg('driver', 'driver-R', [0, 2.2, 1.2])
    reg('pad', 'pad-R', [-1.0, OVAL_Y * 0.9, 0])
    reg('shell', 'shell-R', [3.2, 0, 0])
    reg('frame', 'headband', [0, BAND_CY + BAND_R + 0.2, 0])
    reg('suspension', 'headband', [3, 11.4, 1.6])
    reg('mic', 'mic', [res.geo.tip.x, res.geo.tip.y, res.geo.tip.z])
    reg('yoke', 'yoke-R', [0, OVAL_Y * 1.22 * 0.95, 0])
    reg('baffle', 'baffle-R', [0, -OVAL_Y * 0.7, 0])
    reg('grille', 'grille-R', [0, 0, 0])
    reg('slider', 'slider-L', [0, 1.4, 0])
    return () => un.forEach((u) => u())
  }, [anchorPrefix, res])

  useEffect(
    () => () => {
      Object.values(res.geo).forEach((g) => g instanceof THREE.BufferGeometry && g.dispose())
      Object.values(res.mats).forEach((m) => m.dispose())
      res.leather.dispose()
      res.weave.dispose()
    },
    [res],
  )

  useFrame(() => {
    if (currentFinish.current !== finish.current) {
      currentFinish.current = finish.current
      const f = headsetFinish(finish.current)
      res.mats.shell.color.set(f.shell)
      res.mats.shell.metalness = f.shellMetal
      res.mats.shell.roughness = f.shellRough
      res.mats.frame.color.set(f.frame)
      res.mats.plate.color.set(f.frame)
      res.mats.pad.color.set(f.pad)
      res.mats.accent.color.set(f.accent)
      res.mats.accent.emissive.set(f.accent)
    }
    const e = driver.explode
    const k = e * e * (3 - 2 * e)
    const w = driver.wear * WEAR_SPREAD
    const p = parts.current
    for (const s of SIDES) {
      const tag = s < 0 ? 'L' : 'R'
      const set = (name: string, dx: number, dy = 0) => {
        const o = p[`${name}-${tag}`]
        if (o) o.position.set(dx * k, dy * k, 0)
      }
      set('shell', 8.2)
      set('baffle', 5.6)
      set('driver', 3.6)
      set('grille', 1.8)
      set('pad', -0.4)
      const yoke = p[`yoke-${tag}`]
      if (yoke) yoke.position.set(s * (CUP_X + 1.5 + w + 8.2 * k), CUP_Y + 2.6 * k, 0)
      const sl = p[`slider-${tag}`]
      if (sl) sl.position.set(s * (CUP_X + 1.5 + w + 4.0 * k), CUP_Y + 7.6 + 5.0 * k, 0)
      const cup = p[`cup-${tag}`]
      if (cup) cup.position.x = s * (CUP_X + w)
    }
    const band = p.headband
    if (band) {
      band.position.set(0, 8.5 * k, 0)
      band.scale.x = 1 + w / (CUP_X + 1.5)
    }
    const mic = p.mic
    if (mic) mic.position.set(-3.4 * k, -3.2 * k, 3.0 * k)
  })

  const ref = (name: string) => (o: THREE.Object3D | null) => {
    parts.current[name] = o
  }
  const { geo, mats } = res

  return (
    <group name="headset">
      <group name="headband" ref={ref('headband')}>
        <mesh name="frame" geometry={geo.frame} material={mats.frame} />
        <mesh name="suspension" geometry={geo.suspension} material={mats.pad} />
      </group>
      {SIDES.map((s) => {
        const tag = s < 0 ? 'L' : 'R'
        return (
          <group key={tag}>
            <group name={`slider-${tag}`} ref={ref(`slider-${tag}`)}>
              <mesh geometry={geo.slider} material={mats.frame} />
            </group>
            <group name={`yoke-${tag}`} ref={ref(`yoke-${tag}`)}>
              <mesh geometry={geo.yoke} material={mats.frame} />
              <mesh geometry={geo.pin} material={mats.plate} position={[0, 0, OVAL_Z + 0.55]} />
              <mesh geometry={geo.pin} material={mats.plate} position={[0, 0, -OVAL_Z - 0.55]} />
            </group>
            {/* Concha: o eixo +X local aponta para fora (longe do ouvido); o lado esquerdo é espelhado */}
            <group name={`cup-${tag}`} ref={ref(`cup-${tag}`)} position={[s * CUP_X, CUP_Y, 0]} scale={[s, 1, 1]}>
              <group name={`shell-${tag}`} ref={ref(`shell-${tag}`)}>
                <mesh geometry={geo.shell} material={mats.shell} />
                <mesh geometry={geo.plate} material={mats.plate} />
                <mesh geometry={geo.ring} material={mats.accent} />
              </group>
              <group name={`baffle-${tag}`} ref={ref(`baffle-${tag}`)}>
                <mesh geometry={geo.baffle} material={mats.baffle} />
              </group>
              <group name={`driver-${tag}`} ref={ref(`driver-${tag}`)}>
                <group position={[-0.05, 0, 0]}>
                  <mesh geometry={geo.driverRing} material={mats.magnet} />
                  <mesh geometry={geo.cone} material={mats.cone} />
                  <mesh geometry={geo.dome} material={mats.dome} />
                  <mesh geometry={geo.magnet} material={mats.magnet} position={[1.05, 0, 0]} />
                </group>
              </group>
              <group name={`grille-${tag}`} ref={ref(`grille-${tag}`)}>
                <mesh geometry={geo.grille} material={mats.grille} position={[-0.25, 0, 0]} />
              </group>
              <group name={`pad-${tag}`} ref={ref(`pad-${tag}`)}>
                <mesh geometry={geo.pad} material={mats.pad} />
              </group>
            </group>
          </group>
        )
      })}
      <group name="mic" ref={ref('mic')}>
        <mesh geometry={geo.boom} material={mats.boom} />
        <mesh geometry={geo.capsule} material={mats.foam} />
        <mesh geometry={geo.muteRing} material={mats.accent} />
      </group>
    </group>
  )
}

export const HEADSET_SIZE = { width: 2 * (CUP_X + 3.4), height: BAND_CY + BAND_R - (CUP_Y - OVAL_Y), top: BAND_CY + BAND_R, bottom: CUP_Y - OVAL_Y }
