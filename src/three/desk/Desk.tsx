import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { normalTexture } from '../core/textures'
import { Mouse } from '../mouse/Mouse'

/**
 * Mesa do setup final (cm): tampo em laminado grafite, mousepad de tecido e pés em aço.
 * Origem no chão, no centro do tampo; a frente (lado da cadeira) aponta para -Z.
 */
export const DESK = { width: 150, depth: 70, top: 73, thickness: 3 }

export function Desk() {
  const mats = useMemo(() => {
    const weave = normalTexture('weave', 14)
    return {
      top: new THREE.MeshPhysicalMaterial({ color: '#1b1f24', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
      edge: new THREE.MeshPhysicalMaterial({ color: '#2a3037', roughness: 0.35, metalness: 0.6 }),
      leg: new THREE.MeshPhysicalMaterial({ color: '#30363d', roughness: 0.3, metalness: 1 }),
      mat: new THREE.MeshPhysicalMaterial({ color: '#121417', roughness: 0.95, normalMap: weave, normalScale: new THREE.Vector2(0.4, 0.4), sheen: 0.5, sheenColor: new THREE.Color('#3b4048'), sheenRoughness: 0.6 }),
      stitch: new THREE.MeshStandardMaterial({ color: '#d77b35', roughness: 0.6 }),
      weave,
    }
  }, [])
  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => (m as THREE.Material | THREE.Texture).dispose())
    },
    [mats],
  )
  const { width: W, depth: D, top: T, thickness: H } = DESK
  return (
    <group name="desk">
      <RoundedBox args={[W, H, D]} radius={1.2} smoothness={4} position={[0, T - H / 2, 0]} material={mats.top} />
      {/* Mousepad: 90 × 40 cm, costura âmbar rente à borda */}
      <RoundedBox args={[92, 0.45, 40]} radius={0.2} smoothness={2} position={[0, T + 0.22, -10]} material={mats.mat} />
      <RoundedBox args={[92.4, 0.3, 40.4]} radius={0.15} smoothness={2} position={[0, T + 0.1, -10]} material={mats.stitch} />
      {/* Mouse à direita de quem está sentado (a cadeira olha para +Z, então a direita é -X) */}
      <group position={[-30, T + 0.45, -14]} rotation={[0, 0.12, 0]}>
        <Mouse />
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 - 9), 0, 0]}>
          <mesh position={[0, (T - H) / 2, 0]} material={mats.leg}>
            <boxGeometry args={[5, T - H, 5]} />
          </mesh>
          <mesh position={[0, 1, 0]} material={mats.leg}>
            <boxGeometry args={[6, 2, D - 8]} />
          </mesh>
          <mesh position={[0, T - H - 1.2, 0]} material={mats.edge}>
            <boxGeometry args={[6, 2.4, D - 10]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, T - H - 4, 18]} material={mats.leg}>
        <boxGeometry args={[W - 22, 4, 2.4]} />
      </mesh>
    </group>
  )
}
