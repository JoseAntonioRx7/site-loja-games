import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Keyboard, createKeyboardDriver } from '../three/keyboard/Keyboard'
import { Headset, createHeadsetDriver } from '../three/headset/Headset'
import { Chair, createChairDriver } from '../three/chair/Chair'
import { Mouse, type MouseFinishId } from '../three/mouse/Mouse'
import { CoilCable, HeadsetStand, KeycapSet, Mousepad } from '../three/accessories/Accessories'
import { ContactBlob, Mirrored, Stage, StudioEnvironment, createStageLook } from '../three/core/Stage'
import type { ChairFinishId, HeadsetFinishId, KeyboardFinishId } from '../data/finishes'

/**
 * Estúdio de captura e inspeção: ?render=lab&p=kb&cam=x,y,z&tgt=x,y,z&explode=0..1&lift=0..1&finish=…
 * Usado pelos scripts de captura e para revisar modelos sem rolar a página.
 */
const q = new URLSearchParams(window.location.search)
const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d)
const vec = (k: string, d: [number, number, number]) => (q.get(k)?.split(',').map(Number) as [number, number, number]) ?? d

function Cam() {
  const { camera } = useThree()
  const cam = vec('cam', [-38, 34, 52])
  const tgt = vec('tgt', [0, 2, 0])
  useEffect(() => {
    camera.position.set(...cam)
    camera.lookAt(...tgt)
    ;(camera as THREE.PerspectiveCamera).fov = num('fov', 28)
    camera.updateProjectionMatrix()
  })
  return null
}

function Ready() {
  const n = useRef(0)
  useFrame(() => {
    n.current++
    if (n.current === 40) (window as unknown as { __renderReady: boolean }).__renderReady = true
  })
  return null
}

export default function RenderStudio() {
  const look = useMemo(createStageLook, [])
  const driver = useMemo(() => {
    const d = createKeyboardDriver()
    d.explode = num('explode', 0)
    d.lift = num('lift', 0)
    return d
  }, [])
  const finish = useMemo(() => ({ current: (q.get('finish') ?? 'obsidian') as KeyboardFinishId }), [])
  const hsDriver = useMemo(() => ({ ...createHeadsetDriver(), explode: num('explode', 0) }), [])
  const hsFinish = useMemo(() => ({ current: (q.get('finish') ?? 'graphite') as HeadsetFinishId }), [])
  const chDriver = useMemo(() => ({ ...createChairDriver(), explode: num('explode', 0), person: num('person', 1), recline: num('recline', 0) }), [])
  const chFinish = useMemo(() => ({ current: (q.get('finish') ?? 'graphite') as ChairFinishId }), [])
  const product = q.get('p') ?? 'kb'
  look.fog.near = 200
  look.fog.far = 600
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080a0d' }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 28, near: 0.5, far: 900 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.0
        }}
      >
        <fog attach="fog" args={['#080a0d', 200, 600]} />
        <StudioEnvironment intensity={1} />
        <Stage look={look} />
        <directionalLight position={[-30, 50, 20]} intensity={1.2} color="#fff6ec" />
        <Cam />
        <Ready />
        {product === 'kb' && (
          <>
            <Keyboard driver={driver} finish={finish} />
            <ContactBlob width={40} depth={22} opacity={0.8} />
            <Mirrored>
              <Keyboard driver={driver} finish={finish} interactive={false} anchorPrefix="kb-mirror" />
            </Mirrored>
          </>
        )}
        {product === 'ch' && (
          <Suspense fallback={null}>
            <Chair driver={chDriver} finish={chFinish} />
            <ContactBlob width={95} depth={95} opacity={0.75} />
          </Suspense>
        )}
        {product === 'ms' && (
          <>
            <Mouse finish={(q.get('finish') ?? 'obsidian') as MouseFinishId} />
            <ContactBlob width={9} depth={15} opacity={0.8} />
            <Mirrored>
              <Mouse finish={(q.get('finish') ?? 'obsidian') as MouseFinishId} />
            </Mirrored>
          </>
        )}
        {product === 'pad' && <Mousepad />}
        {product === 'cable' && <CoilCable />}
        {product === 'caps' && <KeycapSet />}
        {product === 'stand' && (
          <>
            <HeadsetStand />
            <ContactBlob width={18} depth={18} opacity={0.8} />
          </>
        )}
        {product === 'hs' && (
          <group position={[0, 20, 0]}>
            <Headset driver={hsDriver} finish={hsFinish} />
          </group>
        )}
      </Canvas>
    </div>
  )
}
