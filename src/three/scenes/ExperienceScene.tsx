import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Keyboard, type KeyboardDriver } from '../keyboard/Keyboard'
import { Headset, createHeadsetDriver } from '../headset/Headset'
import { Chair, createChairDriver, preloadChair } from '../chair/Chair'
import { Desk } from '../desk/Desk'
import { ContactBlob, Mirrored, Stage, StudioEnvironment, createStageLook, type StageLook } from '../core/Stage'
import { projectAnchors } from '../core/anchors'
import { WORLD, type ExpState } from '../../animations/timelines/experienceTimeline'
import type { Quality } from '../core/quality'
import type { ChairFinishId, HeadsetFinishId, KeyboardFinishId } from '../../data/finishes'
import type { KeyDef } from '../keyboard/layout'

/** Interação do visitante: ponteiro (luz e paralaxe) e arraste (giro do produto em foco). */
export interface ExpInput {
  px: number
  py: number
  yaw: number
  dragging: boolean
  /** Produto que o arraste gira: 0 teclado, 1 headset, 2 cadeira. */
  focus: number
}

export interface ExpFinishes {
  keyboard: { current: KeyboardFinishId }
  headset: { current: HeadsetFinishId }
  chair: { current: ChairFinishId }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface RigProps {
  state: ExpState
  input: React.RefObject<ExpInput>
  look: StageLook
  mount: number
  quality: Quality
  finishes: ExpFinishes
  kbDriver: KeyboardDriver
  onReady?: () => void
  onKeyHover?: (key: KeyDef | null) => void
  onKeyDown?: (key: KeyDef) => void
}

function Rig({ state, input, look, mount, quality, finishes, kbDriver, onReady, onKeyHover, onKeyDown }: RigProps) {
  const { camera, scene, size } = useThree()
  const cur = useRef<ExpState>({ ...state })
  const user = useRef({ px: 0, py: 0, yaw: [0, 0, 0] })
  const look3 = useRef(new THREE.Vector3())
  const kb = useRef<THREE.Group>(null)
  const kbMirror = useRef<THREE.Group>(null)
  const kbBlob = useRef<THREE.Group>(null)
  const hs = useRef<THREE.Group>(null)
  const ch = useRef<THREE.Group>(null)
  const desk = useRef<THREE.Group>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.SpotLight>(null)
  const hsDriver = useMemo(createHeadsetDriver, [])
  const chDriver = useMemo(createChairDriver, [])
  const ready = useRef(false)
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }), [])
  const high = quality === 'high'

  // A cadeira (GLB) começa a baixar quando o headset entra em cena, antes de ser necessária
  useEffect(() => {
    if (mount >= 1) preloadChair()
  }, [mount])

  useFrame((clock, dt) => {
    const d = Math.min(dt, 0.05)
    const c = cur.current
    for (const k of Object.keys(state) as (keyof ExpState)[]) c[k] = THREE.MathUtils.damp(c[k], state[k], 5, d)
    const inp = input.current
    const u = user.current
    u.px = THREE.MathUtils.damp(u.px, inp?.px ?? 0, 3, d)
    u.py = THREE.MathUtils.damp(u.py, inp?.py ?? 0, 3, d)
    // Arraste: vale nos capítulos livres; fora deles o produto volta ao roteiro
    if (inp && c.free < 0.5 && !inp.dragging) inp.yaw = THREE.MathUtils.damp(inp.yaw, 0, 2.5, d)
    for (let i = 0; i < 3; i++) {
      const target = inp && inp.focus === i ? inp.yaw : 0
      u.yaw[i] = THREE.MathUtils.damp(u.yaw[i], target, 7, d)
    }
    const intro = c.intro
    const t = clock.clock.elapsedTime

    // Câmera (com paralaxe discreta do ponteiro e aproximação na entrada)
    const cam = camera as THREE.PerspectiveCamera
    tmp.a.set(c.tgtX, c.tgtY, c.tgtZ)
    tmp.b.set(c.camX, c.camY, c.camZ).sub(tmp.a)
    const dist = tmp.b.length()
    tmp.b.multiplyScalar(1 + (1 - intro) * 0.28)
    cam.position.copy(tmp.a).add(tmp.b)
    cam.position.x += u.px * dist * 0.025
    cam.position.y -= u.py * dist * 0.015
    look3.current.copy(tmp.a)
    cam.lookAt(look3.current)
    if (Math.abs(cam.fov - c.fov) > 0.01) {
      cam.fov = c.fov
      cam.updateProjectionMatrix()
    }

    // Neblina proporcional ao enquadramento: o produto em foco fica nítido, os outros se apagam ao fundo
    look.fog.near = dist * 1.15
    look.fog.far = dist * 2.4 + 60
    look.glowStrength.value = c.glow * (0.4 + 0.6 * intro)

    // ── Teclado: no palco, ou voando até a mesa no setup final
    const kd = c.kbDesk
    const kdE = kd * kd * (3 - 2 * kd)
    const [cx, cy, cz] = WORLD.chair
    const [dx, dy, dz] = WORLD.keyboardOnDesk
    if (kb.current) {
      const g = kb.current
      g.position.set(
        THREE.MathUtils.lerp(WORLD.keyboard[0], cx + dx, kdE),
        THREE.MathUtils.lerp(WORLD.keyboard[1] + c.kbY, cy + dy, kdE) + Math.sin(Math.PI * kd) * 55,
        THREE.MathUtils.lerp(WORLD.keyboard[2], cz + dz, kdE),
      )
      g.rotation.set(Math.sin(Math.PI * kd) * -0.5, c.kbRot + u.yaw[0] - (1 - intro) * 0.7, 0)
      g.visible = mount >= 0
    }
    if (kbMirror.current && kb.current) {
      const m = kbMirror.current
      m.position.copy(kb.current.position)
      m.rotation.copy(kb.current.rotation)
      // desmontado ou suspenso, o reflexo duplicaria as camadas abaixo do chão
      m.visible = kd < 0.02 && c.kbExplode < 0.05 && c.kbY < 1
    }
    if (kbBlob.current) kbBlob.current.visible = kd < 0.02 && c.kbY < 3
    kbDriver.explode = c.kbExplode
    kbDriver.lift = c.kbLift

    // ── Headset: suspenso no palco (flutua de leve) ou vestido pela figura
    const hm = c.hsMount
    const hmE = hm * hm * (3 - 2 * hm)
    const chairYaw = c.chRot + u.yaw[2]
    if (hs.current) {
      const g = hs.current
      const bob = Math.sin(t * 0.9) * 0.6 * (1 - hmE)
      tmp.c.set(...WORLD.headOffset).applyAxisAngle(THREE.Object3D.DEFAULT_UP, chairYaw)
      g.position.set(
        THREE.MathUtils.lerp(WORLD.headset[0], cx + tmp.c.x, hmE),
        THREE.MathUtils.lerp(WORLD.headset[1] + bob, cy + tmp.c.y, hmE) + Math.sin(Math.PI * hm) * 45 + c.hsLift,
        THREE.MathUtils.lerp(WORLD.headset[2], cz + tmp.c.z, hmE),
      )
      g.rotation.set(THREE.MathUtils.lerp(c.hsTilt, 0, hmE), THREE.MathUtils.lerp(c.hsRot + u.yaw[1], chairYaw, hmE), 0)
      g.visible = mount >= 1
    }
    hsDriver.explode = c.hsExplode
    // Abre as conchas um pouco antes de pousar e volta a fechar se sair da cabeça
    hsDriver.wear = smooth(0.55, 0.95, hm) * (1 - smooth(4, 30, c.hsLift))

    // ── Cadeira e mesa
    if (ch.current) {
      ch.current.position.set(cx, cy, cz)
      ch.current.rotation.y = chairYaw
    }
    chDriver.explode = c.chExplode
    chDriver.person = c.chPerson
    chDriver.recline = c.chRecline
    chDriver.height = c.chHeight
    chDriver.arms = c.chArms
    if (desk.current) {
      const r = c.desk
      desk.current.position.set(cx + WORLD.deskOffset[0], cy - (1 - r) * 80, cz + WORLD.deskOffset[2])
      desk.current.visible = r > 0.01
    }

    // Luz: a chave acompanha o ponteiro; o contorno âmbar aparece com a entrada
    scene.environmentIntensity = 0.12 + 0.88 * intro
    scene.environmentRotation.set(u.py * 0.08, 0.35 + u.px * 0.4, 0)
    if (key.current) {
      key.current.position.set(c.tgtX - dist * 0.6 + u.px * dist * 0.3, c.tgtY + dist * 0.9, c.tgtZ + dist * 0.5)
      key.current.target.position.set(c.tgtX, c.tgtY, c.tgtZ)
      key.current.target.updateMatrixWorld()
      key.current.intensity = 1.25 * intro
    }
    if (rim.current) {
      rim.current.position.set(c.tgtX + dist * 0.9, c.tgtY + dist * 0.35, c.tgtZ - dist * 0.9)
      rim.current.target.position.set(c.tgtX, c.tgtY, c.tgtZ)
      rim.current.target.updateMatrixWorld()
      rim.current.distance = dist * 4
      rim.current.intensity = 0.9 * intro
    }

    // Hotspots: projeta as âncoras na tela (a camada HTML lê o resultado)
    scene.updateMatrixWorld()
    cam.updateMatrixWorld()
    projectAnchors(cam, size.width, size.height)

    if (!ready.current) {
      ready.current = true
      onReady?.()
    }
  }, -1)

  return (
    <>
      <directionalLight ref={key} intensity={0} color="#fff4e6" />
      <spotLight ref={rim} angle={0.35} penumbra={1} decay={0} intensity={0} color="#d77b35" />
      <group ref={kb} name="exp-keyboard">
        <Keyboard driver={kbDriver} finish={finishes.keyboard} onKeyHover={onKeyHover} onKeyDown={onKeyDown} />
      </group>
      <group ref={kbBlob}>
        <ContactBlob width={44} depth={24} opacity={0.8} />
      </group>
      {high && (
        <Mirrored>
          <group ref={kbMirror}>
            <Keyboard driver={kbDriver} finish={finishes.keyboard} interactive={false} anchorPrefix="kb-mirror" />
          </group>
        </Mirrored>
      )}
      {mount >= 1 && (
        <>
          <group ref={hs} name="exp-headset">
            <Headset driver={hsDriver} finish={finishes.headset} />
          </group>
          <group position={[WORLD.headset[0], 0, WORLD.headset[2]]}>
            <ContactBlob width={34} depth={20} opacity={0.35} />
          </group>
        </>
      )}
      {mount >= 2 && (
        <Suspense fallback={null}>
          <group ref={ch} name="exp-chair">
            <Chair driver={chDriver} finish={finishes.chair} />
            <ContactBlob width={100} depth={100} opacity={0.75} />
          </group>
          <group ref={desk} visible={false}>
            <Desk />
            <ContactBlob width={170} depth={90} opacity={0.6} />
          </group>
        </Suspense>
      )}
    </>
  )
}

export interface ExperienceSceneProps extends Omit<RigProps, 'look'> {
  active: boolean
}

/** Canvas único e persistente da experiência (carregado sob demanda). */
export default function ExperienceScene({ active, quality, ...rig }: ExperienceSceneProps) {
  const high = quality === 'high'
  const look = useMemo(createStageLook, [])
  return (
    <Canvas
      className="xp__canvas"
      frameloop={active ? 'always' : 'never'}
      dpr={high ? [1, 1.75] : [1, 1.25]}
      camera={{ fov: 30, near: 1, far: 3000, position: [-30, 30, 50] }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.0
      }}
    >
      <fog attach="fog" args={['#080a0d', 120, 420]} />
      <StudioEnvironment intensity={0.12} />
      <Stage look={look} floorRadius={1400} />
      <Rig look={look} quality={quality} {...rig} />
    </Canvas>
  )
}
