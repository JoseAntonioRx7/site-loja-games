import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { studioEnvironment } from './studioEnv'

/** Ambiente HDR procedural aplicado à cena. */
export function StudioEnvironment({ intensity = 1 }: { intensity?: number }) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.environment = studioEnvironment()
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene])
  return null
}

export const OBSIDIAN = new THREE.Color('#080a0d')

/**
 * Aparência do palco, mutável e lida a cada frame: cor do fundo, halo (cor, posição, força),
 * neblina e quanto do reflexo aparece no chão. A rig do filme interpola esses valores entre capítulos.
 */
export interface StageLook {
  bg: THREE.Color
  glow: THREE.Color
  glowPos: THREE.Vector2
  glowStrength: { value: number }
  fog: { near: number; far: number }
  /** Opacidade do chão por cima do reflexo (1 = sem reflexo). */
  floorOpacity: { value: number }
}

export const createStageLook = (): StageLook => ({
  bg: OBSIDIAN.clone(),
  glow: new THREE.Color('#1a2230'),
  glowPos: new THREE.Vector2(0.32, 0.78),
  glowStrength: { value: 1 },
  fog: { near: 120, far: 420 },
  floorOpacity: { value: 0.82 },
})

const backdropVS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const backdropFS = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uGlow;
  uniform vec2 uCenter;
  uniform float uStrength;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 p = (vUv - uCenter) * vec2(1.5, 1.0);
    float glow = exp(-dot(p, p) * 3.6) * uStrength;
    vec3 col = uBg + uGlow * glow;
    // Vinheta e grão finíssimo (evita faixas no degradê escuro)
    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * 0.55;
    col += (hash(vUv * 913.0) - 0.5) * 0.006;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

/** Fundo que acompanha a câmera (nunca mostra bordas), com um halo de luz e vinheta. */
function Backdrop({ look }: { look: StageLook }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: backdropVS,
        fragmentShader: backdropFS,
        uniforms: { uBg: { value: look.bg }, uGlow: { value: look.glow }, uCenter: { value: look.glowPos }, uStrength: look.glowStrength },
        depthWrite: false,
        depthTest: false,
        fog: false,
        toneMapped: false,
      }),
    [look],
  )
  const mesh = useMemo(() => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), [mat])
  const { camera } = useThree()
  const dir = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera
    const dist = cam.far * 0.9
    camera.getWorldDirection(dir)
    mesh.position.copy(camera.position).addScaledVector(dir, dist)
    mesh.quaternion.copy(camera.quaternion)
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist * 1.05
    mesh.scale.set(h * cam.aspect, h, 1)
  })
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mat.dispose()
    },
    [mesh, mat],
  )
  return <primitive object={mesh} renderOrder={-10} frustumCulled={false} />
}

/**
 * Chão: plano translúcido da cor do fundo, desenhado por cima do reflexo (as peças espelhadas em y < 0).
 * Ele se dissolve com a distância (alphaMap radial): não há linha de horizonte.
 */
function Floor({ look, radius }: { look: StageLook; radius: number }) {
  const alpha = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.4, '#fff')
    grad.addColorStop(1, '#000')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: OBSIDIAN.clone(), alphaMap: alpha, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
    [alpha],
  )
  useEffect(
    () => () => {
      alpha.dispose()
      mat.dispose()
    },
    [alpha, mat],
  )
  useFrame(() => {
    mat.color.copy(look.bg)
    mat.opacity = look.floorOpacity.value
  })
  return (
    <mesh name="floor" rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={2}>
      <circleGeometry args={[radius, 96]} />
    </mesh>
  )
}

/** Fundo da cena e neblina acompanham o "look". */
function LookSync({ look }: { look: StageLook }) {
  const scene = useThree((s) => s.scene)
  useFrame(() => {
    if (scene.background instanceof THREE.Color) scene.background.copy(look.bg)
    else scene.background = look.bg.clone()
    const fog = scene.fog as THREE.Fog | null
    if (fog) {
      fog.color.copy(look.bg)
      fog.near = look.fog.near
      fog.far = look.fog.far
    }
  })
  return null
}

export function Stage({ look, floorRadius = 900 }: { look: StageLook; floorRadius?: number }) {
  return (
    <>
      <LookSync look={look} />
      <Backdrop look={look} />
      <Floor look={look} radius={floorRadius} />
    </>
  )
}

/** Reflexo: os mesmos objetos espelhados abaixo do chão. */
export function Mirrored({ children }: { children: React.ReactNode }) {
  return <group scale={[1, -1, 1]}>{children}</group>
}

/** Sombra de contato barata: textura borrada num plano. */
export function ContactBlob({ width, depth, opacity = 0.7, y = 0.02 }: { width: number; depth: number; opacity?: number; y?: number }) {
  const tex = useMemo(() => {
    const W = 256
    const H = 128
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const g = c.getContext('2d')!
    g.filter = 'blur(14px)'
    g.fillStyle = 'rgba(0,0,0,0.55)'
    g.beginPath()
    g.ellipse(W / 2, H / 2, W * 0.38, H * 0.3, 0, 0, Math.PI * 2)
    g.fill()
    g.filter = 'blur(5px)'
    g.fillStyle = 'rgba(0,0,0,0.7)'
    g.beginPath()
    g.ellipse(W / 2, H / 2, W * 0.32, H * 0.2, 0, 0, Math.PI * 2)
    g.fill()
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} renderOrder={3}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
