import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Keyboard, createKeyboardDriver } from '../../three/keyboard/Keyboard'
import { Headset, createHeadsetDriver } from '../../three/headset/Headset'
import { Chair, createChairDriver } from '../../three/chair/Chair'
import { Mouse, type MouseFinishId } from '../../three/mouse/Mouse'
import { ContactBlob, StudioEnvironment } from '../../three/core/Stage'
import { finishStore } from '../../state/finish'
import type { Product } from '../../data/products'

/** Enquadramento por modelo: [posição da câmera, alvo, distância mínima, máxima]. */
const VIEW = {
  keyboard: { cam: [-46, 44, 64], tgt: [0, 1, 0], min: 34, max: 130, blob: [40, 22] },
  headset: { cam: [-32, 22, 56], tgt: [0, 0, 0], min: 30, max: 110, blob: [0, 0] },
  chair: { cam: [-210, 140, 270], tgt: [0, 62, 0], min: 150, max: 460, blob: [95, 95] },
  mouse: { cam: [-16, 13, 22], tgt: [0, 1.6, 0], min: 10, max: 46, blob: [9, 15] },
} as const

/**
 * Visualizador 3D da página de produto: carregado só quando a pessoa pede ("Ver em 3D").
 * Arraste para girar, role ou pince para aproximar. O acabamento segue o seletor da página.
 */
export default function ProductViewer({ product }: { product: Product }) {
  const model = product.model!
  const v = VIEW[model]
  const kb = useMemo(createKeyboardDriver, [])
  const hs = useMemo(createHeadsetDriver, [])
  const ch = useMemo(() => ({ ...createChairDriver(), person: 0 }), [])
  const signal = product.availability === 'drop' && product.finishes?.length === 1
  const kbFinish = useMemo(() => (signal ? { current: 'signal' as const } : finishStore.keyboard.ref), [signal])
  return (
    <Canvas
      className="viewer__canvas"
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.5, far: 2000, position: v.cam as unknown as [number, number, number] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.setClearColor(0x000000, 0)
      }}
    >
      <StudioEnvironment intensity={1} />
      <directionalLight position={[-30, 50, 20]} intensity={1.2} color="#fff6ec" />
      <OrbitControls
        target={v.tgt as unknown as [number, number, number]}
        enablePan={false}
        minDistance={v.min}
        maxDistance={v.max}
        maxPolarAngle={Math.PI * 0.49}
        enableDamping
        autoRotate
        autoRotateSpeed={0.6}
      />
      {model === 'keyboard' && <Keyboard driver={kb} finish={kbFinish} interactive={false} anchorPrefix="pv-kb" />}
      {model === 'headset' && <Headset driver={hs} finish={finishStore.headset.ref} anchorPrefix="pv-hs" />}
      {model === 'chair' && (
        <Suspense fallback={null}>
          <Chair driver={ch} finish={finishStore.chair.ref} anchorPrefix="pv-ch" withPerson={false} />
        </Suspense>
      )}
      {model === 'mouse' && <Mouse finish={(product.id.endsWith('signal') ? 'signal' : 'obsidian') as MouseFinishId} />}
      {v.blob[0] > 0 && <ContactBlob width={v.blob[0]} depth={v.blob[1]} opacity={0.6} />}
    </Canvas>
  )
}
