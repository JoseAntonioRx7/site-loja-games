import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { KEYS, KNOB, STABILIZED, U, COLS, DEPTH_U, keyCenter, type KeyDef } from './layout'
import { keycapGeometry } from './keycap'
import { legendAtlas, legendRect } from './legends'
import { keyboardFinish, type KeyboardFinishId } from '../../data/finishes'
import { registerAnchor } from '../core/anchors'

/**
 * Teclado mecânico 75% procedural com partes nomeadas e hierarquia real:
 * keyboard › deck (inclinado) › keycaps · switches · stabilizers · plate · gaskets · plate-foam · pcb · case-foam · case · screws · knob.
 *
 * O "driver" é um objeto mutável lido a cada frame: `explode` (0→1 desmonta), `lift` (eleva WASD/Esc),
 * `press` (alvo de pressão por tecla) e `hover`. Trocar pelo GLB oficial: mantenha os nomes dos grupos.
 */

export interface KeyboardDriver {
  explode: number
  lift: number
  /** Alvo de pressão (0/1) por id de tecla. */
  press: Float32Array
  /** Tecla sob o cursor (-1 = nenhuma). */
  hover: number
}

export const createKeyboardDriver = (): KeyboardDriver => ({ explode: 0, lift: 0, press: new Float32Array(KEYS.length), hover: -1 })

const TILT = THREE.MathUtils.degToRad(6)
/** Altura (cm) do topo do plate no centro, medida do chão. */
const DECK_Y = 2.05
const PLATE_W = COLS * U
const PLATE_D = DEPTH_U * U
const BEZEL = { side: 1.0, front: 1.0, back: 1.35 }
const CASE_RIM = 0.58
const CAP_BASE = 0.64
const TRAVEL = 0.38
const LIFT_H = 2.1

/** Deslocamento de cada camada na vista explodida (cm, no eixo do deck) — a ordem real de montagem. */
const EXPLODE: Record<string, [number, number]> = {
  keycaps: [10.5, -1.6],
  switches: [7.2, -1.1],
  stabilizers: [7.2, -1.1],
  plate: [4.6, -0.7],
  gaskets: [4.6, -0.7],
  'plate-foam': [3.0, -0.45],
  pcb: [1.7, -0.25],
  'case-foam': [0.55, -0.08],
  case: [-1.6, 0.3],
  screws: [-5.4, 0.6],
}

// ───────────────────────────── geometria ─────────────────────────────

function rrShape(w: number, d: number, r: number, cx = 0, cz = 0) {
  // Shape no plano XY com y = -z (depois de rotateX(-π/2) volta a ser z)
  const s = new THREE.Shape()
  const x0 = cx - w / 2
  const x1 = cx + w / 2
  const y0 = -(cz + d / 2)
  const y1 = -(cz - d / 2)
  s.moveTo(x0 + r, y0)
  s.lineTo(x1 - r, y0)
  s.quadraticCurveTo(x1, y0, x1, y0 + r)
  s.lineTo(x1, y1 - r)
  s.quadraticCurveTo(x1, y1, x1 - r, y1)
  s.lineTo(x0 + r, y1)
  s.quadraticCurveTo(x0, y1, x0, y1 - r)
  s.lineTo(x0, y0 + r)
  s.quadraticCurveTo(x0, y0, x0 + r, y0)
  return s
}

function extrudeY(shape: THREE.Shape, bottom: number, top: number, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: top - bottom - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevel > 0 ? 4 : 0,
    curveSegments: 10,
  })
  g.rotateX(-Math.PI / 2)
  g.translate(0, bottom + bevel, 0)
  return g
}

/** Achata a base no chão do mundo (y = 0) projetando os vértices de baixo ao longo do eixo do deck. */
function flattenBottom(g: THREE.BufferGeometry, below: number) {
  const p = g.attributes.position as THREE.BufferAttribute
  const s = Math.sin(TILT)
  const c = Math.cos(TILT)
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > below) continue
    const z = p.getZ(i)
    p.setY(i, (z * s - DECK_Y) / c)
  }
  p.needsUpdate = true
  g.computeBoundingSphere()
  return g
}

function switchHoles(shape: THREE.Shape, size: number) {
  for (const k of KEYS) {
    const [x, z] = keyCenter(k)
    shape.holes.push(rrShape(size, size, 0.05, x, z))
  }
  const kx = (KNOB.x - COLS / 2) * U
  const kz = (KNOB.z - DEPTH_U / 2) * U
  shape.holes.push(rrShape(1.3, 1.3, 0.6, kx, kz))
  return shape
}

function caseGeometry() {
  const w = PLATE_W + BEZEL.side * 2
  const d = PLATE_D + BEZEL.front + BEZEL.back
  const cz = (BEZEL.front - BEZEL.back) / 2
  const ring = rrShape(w, d, 1.05, 0, cz)
  ring.holes.push(rrShape(PLATE_W + 0.16, PLATE_D + 0.16, 0.3, 0, 0))
  const walls = flattenBottom(extrudeY(ring, -3.4, CASE_RIM, 0.2), -3.0)
  const floor = flattenBottom(extrudeY(rrShape(PLATE_W + 0.4, PLATE_D + 0.4, 0.3), -3.4, -1.45), -3.0)
  const merged = mergeGeometries([walls, floor])!
  walls.dispose()
  floor.dispose()
  return merged
}

function knobGeometry() {
  const g = new THREE.CylinderGeometry(0.82, 0.86, 1.15, 120, 1, false)
  const p = g.attributes.position as THREE.BufferAttribute
  const n = g.attributes.normal as THREE.BufferAttribute
  // Serrilhado (knurl) só na lateral
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) continue
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const k = Math.cos(a * 60) > 0 ? 1 : 0.965
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  g.computeVertexNormals()
  g.translate(0, 1.15 / 2, 0)
  return g
}

function switchParts() {
  const bottom = new THREE.BoxGeometry(1.38, 0.36, 1.38)
  bottom.translate(0, -0.33, 0)
  const top = new THREE.CylinderGeometry(0.66, 0.76, 0.56, 4, 1)
  top.rotateY(Math.PI / 4)
  top.translate(0, 0.28, 0)
  const slider = new THREE.BoxGeometry(0.55, 0.3, 0.55)
  slider.translate(0, 0.5, 0)
  const crossA = new THREE.BoxGeometry(0.42, 0.24, 0.12)
  crossA.translate(0, 0.76, 0)
  const crossB = new THREE.BoxGeometry(0.12, 0.24, 0.42)
  crossB.translate(0, 0.76, 0)
  const stem = mergeGeometries([slider, crossA, crossB])!
  slider.dispose()
  crossA.dispose()
  crossB.dispose()
  return { bottom, top, stem }
}

function pcbTexture() {
  const W = 2048
  const H = Math.round((W * PLATE_D) / PLATE_W)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = '#0d1012'
  g.fillRect(0, 0, W, H)
  const sx = W / PLATE_W
  const toPx = (x: number, z: number): [number, number] => [(x + PLATE_W / 2) * sx, (z + PLATE_D / 2) * sx]
  // Trilhas: segmentos ortogonais finos, cobre sob a máscara
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  g.strokeStyle = 'rgba(150,120,80,0.16)'
  g.lineWidth = 3
  for (const k of KEYS) {
    const [x, z] = keyCenter(k)
    const [px, pz] = toPx(x, z)
    g.beginPath()
    g.moveTo(px + 18, pz + 10)
    const dx = (rnd() - 0.5) * 120
    g.lineTo(px + 18, pz + 40 + rnd() * 30)
    g.lineTo(px + 18 + dx, pz + 40 + rnd() * 30)
    g.stroke()
  }
  // Pads dourados de cada switch + diodo
  for (const k of KEYS) {
    const [x, z] = keyCenter(k)
    const [px, pz] = toPx(x, z)
    g.fillStyle = '#b8955a'
    g.beginPath()
    g.arc(px - 18, pz - 14, 7, 0, Math.PI * 2)
    g.arc(px + 22, pz - 20, 7, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#2a2e33'
    g.fillRect(px - 10, pz + 18, 22, 9)
    g.strokeStyle = 'rgba(220,220,215,0.35)'
    g.lineWidth = 2
    g.strokeRect(px - 34, pz - 34, 68, 68)
  }
  g.fillStyle = 'rgba(225,222,214,0.55)'
  g.font = '500 30px "IBM Plex Mono", monospace'
  g.fillText('MODEL GAMING  MG K1  REV.A', 60, H - 40)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// ───────────────────────────── materiais ─────────────────────────────

function keycapMaterial(atlas: { value: THREE.Texture }) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.58, metalness: 0, clearcoat: 0.05, clearcoatRoughness: 0.7, specularIntensity: 0.6 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLegends = atlas
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aTop;
        attribute vec2 aCapUv;
        attribute vec4 aLegend;
        attribute vec3 aLegendColor;
        attribute float aHover;
        varying float vTop;
        varying vec2 vCapUv;
        varying vec4 vLegend;
        varying vec3 vLegendColor;
        varying float vHover;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTop = aTop; vCapUv = aCapUv; vLegend = aLegend; vLegendColor = aLegendColor; vHover = aHover;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uLegends;
        varying float vTop;
        varying vec2 vCapUv;
        varying vec4 vLegend;
        varying vec3 vLegendColor;
        varying float vHover;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 luv = vCapUv;
        float inside = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0);
        float la = texture2D(uLegends, vLegend.xy + clamp(luv, 0.0, 1.0) * vLegend.zw).r * inside * smoothstep(0.5, 0.95, vTop) * step(0.001, vLegend.z);
        vec3 legendCol = mix(vLegendColor, vec3(0.843, 0.482, 0.208), vHover * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, legendCol, la);
        diffuseColor.rgb += vHover * vec3(0.035, 0.018, 0.004);`,
      )
  }
  m.customProgramCacheKey = () => 'mg-keycap'
  return m
}

// ───────────────────────────── componente ─────────────────────────────

interface Group {
  key: string
  geometry: THREE.BufferGeometry
  keys: KeyDef[]
}

export interface KeyboardProps {
  driver: KeyboardDriver
  finish: { current: KeyboardFinishId }
  /** Teclas respondem a hover/clique. */
  interactive?: boolean
  /** Prefixo dos ids de âncora (hotspots). */
  anchorPrefix?: string
  onKeyHover?: (key: KeyDef | null) => void
  onKeyDown?: (key: KeyDef) => void
}

export function Keyboard({ driver, finish, interactive = true, anchorPrefix = 'kb', onKeyHover, onKeyDown }: KeyboardProps) {
  const parts = useRef<Record<string, THREE.Group | null>>({})
  const capMeshes = useRef<THREE.InstancedMesh[]>([])
  const stemMesh = useRef<THREE.InstancedMesh>(null)
  const pressCur = useRef(new Float32Array(KEYS.length))
  const hoverCur = useRef(new Float32Array(KEYS.length))
  const liftCur = useRef(-1)
  const currentFinish = useRef<KeyboardFinishId | null>(null)

  const res = useMemo(() => {
    const groups = new Map<string, Group>()
    for (const k of KEYS) {
      const key = `${k.w}:${k.row}`
      if (!groups.has(key)) groups.set(key, { key, geometry: keycapGeometry(k.w, k.row).clone(), keys: [] })
      groups.get(key)!.keys.push(k)
    }
    const sw = switchParts()
    const plateShape = switchHoles(rrShape(PLATE_W, PLATE_D, 0.25), 1.4)
    const foamShape = switchHoles(rrShape(PLATE_W - 0.3, PLATE_D - 0.3, 0.25), 1.5)
    const pcbTex = pcbTexture()
    pcbTex.repeat.set(1 / PLATE_W, -1 / PLATE_D)
    pcbTex.offset.set(0.5, 0.5)
    return {
      groups: [...groups.values()],
      sw,
      plate: extrudeY(plateShape, -0.15, 0),
      plateFoam: extrudeY(foamShape, -0.47, -0.17),
      pcb: extrudeY(rrShape(PLATE_W - 0.2, PLATE_D - 0.2, 0.25), -0.66, -0.5),
      caseFoam: extrudeY(rrShape(PLATE_W - 0.1, PLATE_D - 0.1, 0.3), -1.42, -0.92),
      caseGeo: caseGeometry(),
      knob: knobGeometry(),
      socket: new THREE.BoxGeometry(1.0, 0.18, 0.5),
      screw: new THREE.CylinderGeometry(0.27, 0.27, 0.22, 24),
      gasket: new THREE.BoxGeometry(1.4, 0.5, 0.28),
      stabHousing: new THREE.BoxGeometry(0.75, 0.55, 1.1),
      pcbTex,
      mats: {
        case: new THREE.MeshPhysicalMaterial({ color: '#24282e', metalness: 1, roughness: 0.36 }),
        plate: new THREE.MeshPhysicalMaterial({ color: '#7b828a', metalness: 1, roughness: 0.34 }),
        foam: new THREE.MeshStandardMaterial({ color: '#2c2e31', roughness: 0.95 }),
        foamLight: new THREE.MeshStandardMaterial({ color: '#d9d5cc', roughness: 0.92 }),
        pcb: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: pcbTex, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
        socket: new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.5 }),
        swBottom: new THREE.MeshPhysicalMaterial({ color: '#1a1c1f', roughness: 0.45 }),
        swTop: new THREE.MeshPhysicalMaterial({ color: '#b5bcc4', roughness: 0.12, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 1 }),
        stem: new THREE.MeshPhysicalMaterial({ color: '#d77b35', roughness: 0.42, clearcoat: 0.3 }),
        knob: new THREE.MeshPhysicalMaterial({ color: '#d77b35', metalness: 1, roughness: 0.3 }),
        steel: new THREE.MeshPhysicalMaterial({ color: '#9ea4aa', metalness: 1, roughness: 0.28 }),
        gasket: new THREE.MeshStandardMaterial({ color: '#3b4049', roughness: 0.85 }),
        stab: new THREE.MeshPhysicalMaterial({ color: '#1b1d20', roughness: 0.4 }),
        wire: new THREE.MeshPhysicalMaterial({ color: '#c8a464', metalness: 1, roughness: 0.25 }),
        port: new THREE.MeshStandardMaterial({ color: '#08090a', roughness: 0.6 }),
      },
    }
  }, [])

  // Material das keycaps depende do atlas (fonte carregada)
  const capMat = useRef<THREE.MeshPhysicalMaterial | null>(null)
  const legendTex = useRef<{ value: THREE.Texture } | null>(null)
  if (!capMat.current) {
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
    blank.needsUpdate = true
    legendTex.current = { value: blank }
    capMat.current = keycapMaterial(legendTex.current)
  }
  useEffect(() => {
    let alive = true
    legendAtlas().then(({ texture, cells }) => {
      if (!alive) return
      legendTex.current!.value = texture
      res.groups.forEach((g) => {
        const attr = g.geometry.getAttribute('aLegend') as THREE.InstancedBufferAttribute
        g.keys.forEach((k, i) => attr.setXYZW(i, ...legendRect(k.legend ? (cells.get(k.legend) ?? -1) : -1)))
        attr.needsUpdate = true
      })
    })
    return () => {
      alive = false
    }
  }, [res])

  // Atributos por instância (legenda, cor da legenda, hover)
  useLayoutEffect(() => {
    for (const g of res.groups) {
      const n = g.keys.length
      g.geometry.setAttribute('aCapUv', g.geometry.getAttribute('uv'))
      g.geometry.setAttribute('aLegend', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4))
      g.geometry.setAttribute('aLegendColor', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3))
      const hover = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)
      hover.setUsage(THREE.DynamicDrawUsage)
      g.geometry.setAttribute('aHover', hover)
    }
  }, [res])

  useEffect(() => {
    const unregister: (() => void)[] = []
    const p = parts.current
    const reg = (id: string, name: string, local: [number, number, number]) => {
      const o = p[name]
      if (o) unregister.push(registerAnchor(`${anchorPrefix}:${id}`, o, local))
    }
    const kw = KEYS.find((k) => k.code === 'KeyW')!
    const [wx, wz] = keyCenter(kw)
    reg('keycaps', 'keycaps', [wx, CAP_BASE + 1.0, wz])
    reg('switches', 'switches', [wx + U * 3, 0.8, wz + U])
    reg('stabilizers', 'stabilizers', [-(COLS / 2 - 3) * U, 0.4, (5.75 - DEPTH_U / 2) * U])
    reg('plate', 'plate', [PLATE_W / 2 - 0.2, 0, PLATE_D / 2 - 0.3])
    reg('gaskets', 'gaskets', [-PLATE_W / 2, -0.1, 0])
    reg('plate-foam', 'plate-foam', [-PLATE_W / 2 + 1, -0.3, PLATE_D / 2 - 0.5])
    reg('pcb', 'pcb', [PLATE_W / 2 - 2, -0.5, PLATE_D / 2 - 0.5])
    reg('case-foam', 'case-foam', [-PLATE_W / 2 + 3, -0.92, PLATE_D / 2 - 0.4])
    reg('case', 'case', [-PLATE_W / 2 - 0.6, 0.2, PLATE_D / 2 + 0.6])
    reg('screws', 'screws', [PLATE_W / 2 - 3, -3.3, 0])
    reg('knob', 'knob', [(KNOB.x - COLS / 2) * U, CAP_BASE + 1.2, (KNOB.z - DEPTH_U / 2) * U])
    const kesc = KEYS[0]
    const [ex, ez] = keyCenter(kesc)
    reg('esc', 'keycaps', [ex, CAP_BASE + 1.2, ez])
    reg('switch-detail', 'switches', [wx, 0.9, wz])
    return () => unregister.forEach((u) => u())
  }, [anchorPrefix])

  // Dispose
  useEffect(
    () => () => {
      res.groups.forEach((g) => g.geometry.dispose())
      ;[res.sw.bottom, res.sw.top, res.sw.stem, res.plate, res.plateFoam, res.pcb, res.caseFoam, res.caseGeo, res.knob, res.socket, res.screw, res.gasket, res.stabHousing].forEach((g) => g.dispose())
      Object.values(res.mats).forEach((m) => m.dispose())
      res.pcbTex.dispose()
      capMat.current?.dispose()
    },
    [res],
  )

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(1, 1, 1), p: new THREE.Vector3() }), [])

  // Matrizes das teclas e switches (pressão + elevação)
  const writeMatrices = (lift: number) => {
    let si = 0
    res.groups.forEach((g, gi) => {
      const mesh = capMeshes.current[gi]
      if (!mesh) return
      g.keys.forEach((k, i) => {
        const [x, z] = keyCenter(k)
        const pr = pressCur.current[k.id]
        const l = k.lift ? lift : 0
        tmp.p.set(x, CAP_BASE - pr * TRAVEL + l * LIFT_H, z)
        tmp.e.set(-l * 0.12, 0, 0)
        tmp.q.setFromEuler(tmp.e)
        tmp.m.compose(tmp.p, tmp.q, tmp.s)
        mesh.setMatrixAt(i, tmp.m)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingSphere = null
    })
    const stems = stemMesh.current
    if (stems) {
      for (const k of KEYS) {
        const [x, z] = keyCenter(k)
        tmp.m.makeTranslation(x, -pressCur.current[k.id] * TRAVEL, z)
        stems.setMatrixAt(si++, tmp.m)
      }
      stems.instanceMatrix.needsUpdate = true
    }
  }

  const applyFinish = (id: KeyboardFinishId) => {
    const f = keyboardFinish(id)
    res.mats.case.color.set(f.case)
    res.mats.case.roughness = f.caseRough
    res.mats.knob.color.set(f.knob)
    const col = { alpha: f.alpha, mod: f.mod, accent: f.accent }
    const leg = { alpha: f.legendAlpha, mod: f.legendMod, accent: f.legendAccent }
    res.groups.forEach((g, gi) => {
      const mesh = capMeshes.current[gi]
      if (!mesh) return
      const lc = g.geometry.getAttribute('aLegendColor') as THREE.InstancedBufferAttribute
      g.keys.forEach((k, i) => {
        mesh.setColorAt(i, tmp.c.set(col[k.kind]))
        tmp.c.set(leg[k.kind]).convertSRGBToLinear()
        lc.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b)
      })
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      lc.needsUpdate = true
    })
  }

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    if (currentFinish.current !== finish.current) {
      currentFinish.current = finish.current
      applyFinish(finish.current)
    }
    // Pressão (rápida para baixo, mola para cima) e hover
    let dirty = false
    for (let i = 0; i < KEYS.length; i++) {
      const target = driver.press[i]
      const cur = pressCur.current[i]
      const next = THREE.MathUtils.damp(cur, target, target > cur ? 38 : 16, d)
      if (Math.abs(next - cur) > 1e-4) {
        pressCur.current[i] = next
        dirty = true
      }
    }
    const lift = driver.lift
    if (Math.abs(lift - liftCur.current) > 1e-4) {
      liftCur.current = lift
      dirty = true
    }
    if (dirty) writeMatrices(lift)

    res.groups.forEach((g) => {
      const attr = g.geometry.getAttribute('aHover') as THREE.InstancedBufferAttribute | undefined
      if (!attr) return
      let changed = false
      g.keys.forEach((k, i) => {
        const target = driver.hover === k.id ? 1 : 0
        const cur = hoverCur.current[k.id]
        const next = THREE.MathUtils.damp(cur, target, 12, d)
        if (Math.abs(next - cur) > 1e-3 || (target === 0 && cur !== 0 && next < 1e-3)) {
          hoverCur.current[k.id] = next < 1e-3 ? 0 : next
          attr.setX(i, hoverCur.current[k.id])
          changed = true
        }
      })
      if (changed) attr.needsUpdate = true
    })

    // Vista explodida: cada camada sobe/desce no eixo do deck, levemente escalonada para trás
    const e = driver.explode
    const ease = e * e * (3 - 2 * e)
    for (const [name, [dy, dz]] of Object.entries(EXPLODE)) {
      const o = parts.current[name]
      if (o) o.position.set(0, dy * ease, dz * ease)
    }
    const knob = parts.current.knob
    if (knob) knob.position.set((KNOB.x - COLS / 2) * U, CAP_BASE + 10.5 * ease, (KNOB.z - DEPTH_U / 2) * U - 1.6 * ease)
  })

  const keyFromEvent = (gi: number, e: ThreeEvent<PointerEvent>) => {
    if (e.instanceId === undefined) return null
    return res.groups[gi].keys[e.instanceId] ?? null
  }

  const setRef = (name: string) => (o: THREE.Group | null) => {
    parts.current[name] = o
  }

  return (
    <group name="keyboard">
      <group name="deck" position={[0, DECK_Y, 0]} rotation={[TILT, 0, 0]}>
        <group name="keycaps" ref={setRef('keycaps')}>
          {res.groups.map((g, gi) => (
            <instancedMesh
              key={g.key}
              ref={(m) => {
                if (!m) return
                const first = !capMeshes.current[gi]
                capMeshes.current[gi] = m
                if (first) {
                  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(g.keys.length * 3).fill(1), 3)
                  currentFinish.current = null
                  writeMatrices(Math.max(0, liftCur.current))
                }
              }}
              args={[g.geometry, capMat.current!, g.keys.length]}
              castShadow={false}
              onPointerMove={
                interactive
                  ? (e) => {
                      e.stopPropagation()
                      const k = keyFromEvent(gi, e)
                      if (k && driver.hover !== k.id) {
                        driver.hover = k.id
                        onKeyHover?.(k)
                        document.body.style.cursor = 'pointer'
                      }
                    }
                  : undefined
              }
              onPointerOut={
                interactive
                  ? (e) => {
                      const k = keyFromEvent(gi, e)
                      if (k && driver.hover !== k.id) return
                      driver.hover = -1
                      onKeyHover?.(null)
                      document.body.style.cursor = ''
                    }
                  : undefined
              }
              onPointerDown={
                interactive
                  ? (e) => {
                      const k = keyFromEvent(gi, e)
                      if (!k) return
                      e.stopPropagation()
                      driver.press[k.id] = 1
                      onKeyDown?.(k)
                      window.setTimeout(() => (driver.press[k.id] = 0), 140)
                    }
                  : undefined
              }
            />
          ))}
        </group>

        <group name="switches" ref={setRef('switches')}>
          <SwitchInstances geometry={res.sw.bottom} material={res.mats.swBottom} />
          <SwitchInstances geometry={res.sw.top} material={res.mats.swTop} renderOrder={3} />
          <instancedMesh
            ref={(m) => {
              if (!m || stemMesh.current === m) return
              stemMesh.current = m
              writeMatrices(Math.max(0, liftCur.current))
            }}
            args={[res.sw.stem, res.mats.stem, KEYS.length]}
          />
        </group>

        <group name="stabilizers" ref={setRef('stabilizers')}>
          {KEYS.filter((k) => STABILIZED.has(k.code)).map((k) => {
            const [x, z] = keyCenter(k)
            const off = k.w > 3 ? 5.0 : 1.19
            return (
              <group key={k.id} position={[x, 0, z]}>
                <mesh geometry={res.stabHousing} material={res.mats.stab} position={[-off, 0.18, 0]} />
                <mesh geometry={res.stabHousing} material={res.mats.stab} position={[off, 0.18, 0]} />
                <mesh material={res.mats.wire} position={[0, -0.05, 0.45]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.04, 0.04, off * 2, 8]} />
                </mesh>
              </group>
            )
          })}
        </group>

        <group name="plate" ref={setRef('plate')}>
          <mesh geometry={res.plate} material={res.mats.plate} />
        </group>
        <group name="gaskets" ref={setRef('gaskets')}>
          {[-1, 1].flatMap((sx) =>
            [-0.32, 0.32].map((fz) => <mesh key={`${sx}${fz}`} geometry={res.gasket} material={res.mats.gasket} position={[sx * (PLATE_W / 2 + 0.05), -0.08, fz * PLATE_D]} rotation={[0, Math.PI / 2, 0]} />),
          )}
          {[-0.3, 0, 0.3].flatMap((fx) =>
            [-1, 1].map((sz) => <mesh key={`${fx}${sz}`} geometry={res.gasket} material={res.mats.gasket} position={[fx * PLATE_W, -0.08, sz * (PLATE_D / 2 + 0.05)]} />),
          )}
        </group>
        <group name="plate-foam" ref={setRef('plate-foam')}>
          <mesh geometry={res.plateFoam} material={res.mats.foamLight} />
        </group>
        <group name="pcb" ref={setRef('pcb')}>
          <mesh geometry={res.pcb} material={res.mats.pcb} />
          {/* Soquetes hot-swap sob a placa */}
          <SocketInstances geometry={res.socket} material={res.mats.socket} />
        </group>
        <group name="case-foam" ref={setRef('case-foam')}>
          <mesh geometry={res.caseFoam} material={res.mats.foam} />
        </group>
        <group name="case" ref={setRef('case')}>
          <mesh geometry={res.caseGeo} material={res.mats.case} />
          {/* Porta USB-C na parede de trás */}
          <mesh material={res.mats.port} position={[0, -0.9, -(PLATE_D / 2 + BEZEL.back) - 0.01]}>
            <boxGeometry args={[0.95, 0.34, 0.1]} />
          </mesh>
        </group>
        <group name="screws" ref={setRef('screws')}>
          {[-0.42, 0, 0.42].flatMap((fx) =>
            [-0.32, 0.32].map((fz) => {
              const x = fx * PLATE_W
              const z = fz * PLATE_D
              const y = (z * Math.sin(TILT) - DECK_Y) / Math.cos(TILT) + 0.05
              return <mesh key={`${fx}${fz}`} geometry={res.screw} material={res.mats.steel} position={[x, y, z]} />
            }),
          )}
        </group>
        <group name="knob" ref={setRef('knob')}>
          <mesh geometry={res.knob} material={res.mats.knob} />
          <mesh material={res.mats.case} position={[0, 1.16, -0.55]}>
            <boxGeometry args={[0.1, 0.02, 0.3]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function SwitchInstances({ geometry, material, renderOrder }: { geometry: THREE.BufferGeometry; material: THREE.Material; renderOrder?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const mat = new THREE.Matrix4()
    KEYS.forEach((k, i) => {
      const [x, z] = keyCenter(k)
      m.setMatrixAt(i, mat.makeTranslation(x, 0, z))
    })
    m.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[geometry, material, KEYS.length]} renderOrder={renderOrder} />
}

function SocketInstances({ geometry, material }: { geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const mat = new THREE.Matrix4()
    KEYS.forEach((k, i) => {
      const [x, z] = keyCenter(k)
      m.setMatrixAt(i, mat.makeTranslation(x + 0.1, -0.76, z - 0.3))
    })
    m.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[geometry, material, KEYS.length]} />
}

export const KEYBOARD_SIZE = { width: PLATE_W + BEZEL.side * 2, depth: PLATE_D + BEZEL.front + BEZEL.back, height: 4.2 }
