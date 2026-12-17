import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { chairFinish, type ChairFinishId } from '../../data/finishes'
import { normalTexture } from '../core/textures'
import { registerAnchor } from '../core/anchors'

/**
 * Cadeira + figura humana, modeladas no Blender (blender/build_chair.py) e exportadas em GLB com Draco.
 * Os materiais do arquivo são substituídos pelos daqui, por nome (fabric, panel, stitch…), para que o
 * acabamento seja trocado em tempo real. Para usar o modelo oficial, mantenha os mesmos nomes de nós.
 *
 * Driver: `recline` (encosto), `height` (pistão), `arms` (altura e profundidade dos braços), `person` (1 = visível,
 * 0 = dissolvida) e `explode` (vista da construção).
 */

export const CHAIR_URL = '/models/chair.glb'
export const DRACO_PATH = '/draco/'

export interface ChairDriver {
  recline: number
  height: number
  arms: number
  person: number
  explode: number
}

export const createChairDriver = (): ChairDriver => ({ recline: 0, height: 0, arms: 0, person: 1, explode: 0 })

const noiseGLSL = /* glsl */ `
  float mgHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mgNoise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mgHash(i), mgHash(i + vec3(1,0,0)), f.x), mix(mgHash(i + vec3(0,1,0)), mgHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(mgHash(i + vec3(0,0,1)), mgHash(i + vec3(1,0,1)), f.x), mix(mgHash(i + vec3(0,1,1)), mgHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
`

/** Dissolução da figura: ruído 3D + altura, com borda âmbar. `visible` = 1 mostra tudo. */
function addDissolve(m: THREE.MeshPhysicalMaterial, visible: { value: number }) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uVisible = visible
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDisPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvDisPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uVisible;\nvarying vec3 vDisPos;\n${noiseGLSL}`)
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float n = mgNoise(vDisPos * 0.12) * 0.65 + mgNoise(vDisPos * 0.45) * 0.35;
        float h = clamp((vDisPos.y - 0.0) / 140.0, 0.0, 1.0);
        float t = n * 0.55 + h * 0.45;
        float cut = 1.0 - uVisible;
        if (t < cut * 1.08 - 0.04) discard;
        float edge = 1.0 - smoothstep(0.0, 0.05, t - (cut * 1.08 - 0.04));
        gl_FragColor.rgb += vec3(0.843, 0.482, 0.208) * edge * step(0.001, cut) * 1.6;`,
      )
  }
  m.customProgramCacheKey = () => 'mg-dissolve'
}

function useChairMaterials() {
  return useMemo(() => {
    const weave = normalTexture('weave', 9)
    const leather = normalTexture('leather', 4)
    const knit = normalTexture('knit', 10)
    const visible = { value: 1 }
    const mats: Record<string, THREE.MeshPhysicalMaterial> = {
      fabric: new THREE.MeshPhysicalMaterial({ color: '#2b2f34', roughness: 0.88, normalMap: weave, normalScale: new THREE.Vector2(0.55, 0.55), sheen: 0.7, sheenRoughness: 0.55, sheenColor: new THREE.Color('#9aa1aa') }),
      panel: new THREE.MeshPhysicalMaterial({ color: '#1b1e22', roughness: 0.6, normalMap: leather, normalScale: new THREE.Vector2(0.3, 0.3), clearcoat: 0.15, clearcoatRoughness: 0.5, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color('#5a616a') }),
      stitch: new THREE.MeshPhysicalMaterial({ color: '#d77b35', roughness: 0.7 }),
      frame: new THREE.MeshPhysicalMaterial({ color: '#3a4047', metalness: 1, roughness: 0.3 }),
      plastic: new THREE.MeshPhysicalMaterial({ color: '#15171a', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
      chrome: new THREE.MeshPhysicalMaterial({ color: '#c9ced3', metalness: 1, roughness: 0.16 }),
      wheel: new THREE.MeshPhysicalMaterial({ color: '#0f1012', roughness: 0.38, clearcoat: 0.6 }),
      skin: new THREE.MeshPhysicalMaterial({ color: '#b07f63', roughness: 0.58, sheen: 0.25, sheenColor: new THREE.Color('#e0a68a'), sheenRoughness: 0.6 }),
      hoodie: new THREE.MeshPhysicalMaterial({ color: '#4a4f56', roughness: 0.92, normalMap: knit, normalScale: new THREE.Vector2(0.45, 0.45), sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color('#8b929b') }),
      pants: new THREE.MeshPhysicalMaterial({ color: '#1d1f23', roughness: 0.9, normalMap: weave, normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#5d636b') }),
      shoe: new THREE.MeshPhysicalMaterial({ color: '#d9d5cd', roughness: 0.62, normalMap: leather, normalScale: new THREE.Vector2(0.2, 0.2) }),
      sole: new THREE.MeshPhysicalMaterial({ color: '#9a958c', roughness: 0.75 }),
      hair: new THREE.MeshPhysicalMaterial({ color: '#1c1714', roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color('#5a4a40'), sheenRoughness: 0.35 }),
    }
    for (const k of ['skin', 'hoodie', 'pants', 'shoe', 'sole', 'hair']) addDissolve(mats[k], visible)
    return { mats, visible, textures: [weave, leather, knit] }
  }, [])
}

export interface ChairProps {
  driver: ChairDriver
  finish: { current: ChairFinishId }
  anchorPrefix?: string
  /** Mostra a figura humana (desligado no catálogo). */
  withPerson?: boolean
}

export function Chair({ driver, finish, anchorPrefix = 'ch', withPerson = true }: ChairProps) {
  const gltf = useGLTF(CHAIR_URL, DRACO_PATH)
  const { mats, visible, textures } = useChairMaterials()
  const currentFinish = useRef<ChairFinishId | null>(null)

  const { root, nodes } = useMemo(() => {
    const root = gltf.scene.clone(true)
    const nodes: Record<string, THREE.Object3D> = {}
    root.traverse((o) => {
      nodes[o.name] = o
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        const name = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).name.replace(/\.\d+$/, '')
        mesh.material = mats[name] ?? mats.plastic
        mesh.castShadow = false
        mesh.receiveShadow = false
      }
    })
    if (nodes.person) nodes.person.visible = withPerson
    // Guarda as posições de repouso para animar a partir delas
    for (const n of Object.values(nodes)) n.userData.rest = n.position.clone()
    return { root, nodes }
  }, [gltf, mats, withPerson])

  useEffect(() => {
    const un: (() => void)[] = []
    const reg = (id: string, name: string, local: [number, number, number]) => {
      const o = nodes[name]
      if (o) un.push(registerAnchor(`${anchorPrefix}:${id}`, o, local))
    }
    reg('headrest', 'headrest', [0, 7, 0])
    reg('backrest', 'backrest', [24, 70, 4])
    reg('lumbar', 'lumbar', [12, 0, 4])
    reg('armrest', 'arm_pad_L', [0, 2, 8])
    reg('seat', 'seat', [-20, 50, -10])
    reg('fabric', 'back_panel', [-8, 40, -2])
    reg('mechanism', 'mechanism', [-12, 42, -2])
    reg('gaslift', 'gaslift', [0, 28, 3])
    reg('base', 'base', [26, 9, 10])
    reg('casters', 'caster_2', [0, 4, 0])
    reg('recline', 'back_pivot', [0, 78, -18])
    return () => un.forEach((u) => u())
  }, [nodes, anchorPrefix])

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
    [mats, textures],
  )

  useFrame(() => {
    if (currentFinish.current !== finish.current) {
      currentFinish.current = finish.current
      const f = chairFinish(finish.current)
      mats.fabric.color.set(f.fabric)
      mats.panel.color.set(f.panel)
      mats.stitch.color.set(f.stitch)
      mats.frame.color.set(f.frame)
    }
    visible.value = driver.person
    if (nodes.person) nodes.person.visible = withPerson && driver.person > 0.001

    const e = driver.explode * driver.explode * (3 - 2 * driver.explode)
    const place = (name: string, dx: number, dy: number, dz: number) => {
      const n = nodes[name]
      const r = n?.userData.rest as THREE.Vector3 | undefined
      if (n && r) n.position.set(r.x + dx, r.y + dy, r.z + dz)
    }
    // Altura (pistão): a parte superior sobe; a camisa do pistão fica na base
    const lift = driver.height * 7
    place('upper', 0, lift - 6 * e, 0)
    place('gaslift', 0, -lift - 18 * e, 0)
    place('base', 0, -26 * e, 0)
    place('casters', 0, -36 * e, 0)
    place('mechanism', 0, -4 * e, 0)
    place('seat', 0, 10 * e, 0)
    place('seat_panel', 0, 13 * e, 0)
    place('seat_stitch_-1', 0, 13 * e, 0)
    place('seat_stitch_1', 0, 13 * e, 0)
    place('back_pivot', 0, 16 * e, -22 * e)
    place('headrest', 0, 6 * e, 20 * e)
    place('lumbar', 0, 0, 20 * e)
    place('armrest_L', 22 * e, 4 * e, 0)
    place('armrest_R', -22 * e, 4 * e, 0)
    // braços: altura (6 cm) e profundidade (3 cm para a frente), os dois ajustes da ficha técnica
    place('arm_pad_L', 0, driver.arms * 6, driver.arms * 3)
    place('arm_pad_R', 0, driver.arms * 6, driver.arms * 3)
    const bp = nodes.back_pivot
    if (bp) bp.rotation.x = -driver.recline * 0.42
  })

  return <primitive object={root} />
}

/** Inicia o download do modelo antes de a cadeira entrar em cena. */
export const preloadChair = () => useGLTF.preload(CHAIR_URL, DRACO_PATH)
