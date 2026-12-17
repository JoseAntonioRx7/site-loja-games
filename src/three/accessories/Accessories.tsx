import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { normalTexture } from '../core/textures'
import { keycapGeometry } from '../keyboard/keycap'
import { U } from '../keyboard/layout'

/**
 * Acessórios do catálogo (cm), procedurais e simples: mousepad, cabo espiral, jogo de keycaps e suporte de
 * headset. Usados no estúdio de captura para gerar as imagens dos produtos. Origem no chão.
 */

function useDispose(items: { dispose: () => void }[]) {
  useEffect(() => () => items.forEach((i) => i.dispose()), [items])
}

export function Mousepad() {
  const mats = useMemo(() => {
    const weave = normalTexture('weave', 18)
    return [
      new THREE.MeshPhysicalMaterial({ color: '#121417', roughness: 0.95, normalMap: weave, normalScale: new THREE.Vector2(0.45, 0.45), sheen: 0.5, sheenColor: new THREE.Color('#3b4048'), sheenRoughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#d77b35', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#8c959d', roughness: 0.5 }),
      weave,
    ] as const
  }, [])
  useDispose(mats as unknown as { dispose: () => void }[])
  const [fabric, stitch, tag] = mats
  return (
    <group name="mousepad">
      <RoundedBox name="surface" args={[90, 0.4, 40]} radius={0.18} smoothness={2} position={[0, 0.22, 0]} material={fabric} />
      <RoundedBox name="stitch" args={[90.4, 0.28, 40.4]} radius={0.14} smoothness={2} position={[0, 0.12, 0]} material={stitch} />
      <mesh name="tag" position={[40.5, 0.43, 16.5]} rotation={[-Math.PI / 2, 0, 0]} material={tag}>
        <planeGeometry args={[4, 1]} />
      </mesh>
    </group>
  )
}

export function CoilCable() {
  const res = useMemo(() => {
    const pts: THREE.Vector3[] = []
    // trecho reto do USB-C até a espiral
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(-34 + i * 2, 0.4, 6 - i * 0.4))
    // espiral: 26 voltas, raio 1,1 cm, passo 0,34 cm, deitada ao longo de X
    const turns = 26
    const steps = turns * 24
    const x0 = -17
    for (let i = 0; i <= steps; i++) {
      const a = (i / 24) * Math.PI * 2
      pts.push(new THREE.Vector3(x0 + i * (0.34 / 24), 1.5 + Math.sin(a) * 1.1, 2.8 + Math.cos(a) * 1.1))
    }
    const xe = x0 + steps * (0.34 / 24)
    // trecho até o conector aviador e depois até o USB-A
    for (let i = 1; i <= 6; i++) pts.push(new THREE.Vector3(xe + i * 1.6, 0.6, 2.8 - i * 0.5))
    const tail: THREE.Vector3[] = []
    for (let i = 0; i <= 10; i++) tail.push(new THREE.Vector3(xe + 14 + i * 1.8, 0.4, -0.2 - Math.sin(i / 10) * 6))
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1)
    const tailCurve = new THREE.CatmullRomCurve3(tail)
    return {
      cable: new THREE.TubeGeometry(curve, steps * 2, 0.24, 8, false),
      tail: new THREE.TubeGeometry(tailCurve, 60, 0.24, 8, false),
      aviatorAt: new THREE.Vector3(xe + 11.5, 0.9, 0),
      tailEnd: tail[tail.length - 1],
    }
  }, [])
  const mats = useMemo(
    () => [
      new THREE.MeshPhysicalMaterial({ color: '#1a1d21', roughness: 0.7, sheen: 0.6, sheenColor: new THREE.Color('#4a505a') }),
      new THREE.MeshPhysicalMaterial({ color: '#9aa2a9', roughness: 0.28, metalness: 1 }),
      new THREE.MeshStandardMaterial({ color: '#d77b35', roughness: 0.5 }),
    ],
    [],
  )
  useDispose([...mats, res.cable, res.tail])
  const [jacket, metal, amber] = mats
  return (
    <group name="coil-cable">
      <mesh name="cable" geometry={res.cable} material={jacket} />
      <mesh name="cable-tail" geometry={res.tail} material={jacket} />
      <group name="usb-c" position={[-36.5, 0.5, 6.8]} rotation={[0, 0.2, 0]}>
        <RoundedBox args={[3.4, 0.9, 1.3]} radius={0.3} smoothness={3} material={jacket} />
        <mesh position={[-2.1, 0, 0]} material={metal}>
          <boxGeometry args={[0.9, 0.3, 0.85]} />
        </mesh>
      </group>
      <group name="aviator" position={res.aviatorAt.toArray()}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={metal}>
          <cylinderGeometry args={[0.75, 0.75, 4.2, 32]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0.6, 0, 0]} material={amber}>
          <cylinderGeometry args={[0.8, 0.8, 0.35, 32]} />
        </mesh>
      </group>
      <group name="usb-a" position={[res.tailEnd.x + 2, 0.6, res.tailEnd.z]}>
        <RoundedBox args={[3.6, 1.1, 1.7]} radius={0.3} smoothness={3} material={jacket} />
        <mesh position={[2.3, 0, 0]} material={metal}>
          <boxGeometry args={[1.4, 0.5, 1.25]} />
        </mesh>
      </group>
    </group>
  )
}

/** Jogo de keycaps: três fileiras espalhadas, Esc e Enter em âmbar. */
export function KeycapSet() {
  const mats = useMemo(
    () => [
      new THREE.MeshPhysicalMaterial({ color: '#16191d', roughness: 0.62, clearcoat: 0.05 }),
      new THREE.MeshPhysicalMaterial({ color: '#2a2f35', roughness: 0.6 }),
      new THREE.MeshPhysicalMaterial({ color: '#d77b35', roughness: 0.55 }),
    ],
    [],
  )
  useDispose(mats)
  const [alpha, mod, accent] = mats
  const caps: { w: number; row: number; x: number; z: number; m: THREE.Material; r: number }[] = []
  const rows = [
    { row: 1, n: 7 },
    { row: 2, n: 7 },
    { row: 3, n: 7 },
  ]
  rows.forEach(({ row, n }, ri) => {
    for (let i = 0; i < n; i++) {
      const isAccent = (ri === 0 && i === 0) || (ri === 2 && i === n - 1)
      const isMod = !isAccent && (i === 0 || i === n - 1)
      caps.push({
        w: isAccent && ri === 2 ? 2.25 : isMod ? 1.5 : 1,
        row,
        x: (i - (n - 1) / 2) * U * 1.32 + (isAccent && ri === 2 ? 1.2 : 0),
        z: (ri - 1) * U * 1.45,
        m: isAccent ? accent : isMod ? mod : alpha,
        r: Math.sin(i * 7.1 + ri * 3.3) * 0.12,
      })
    }
  })
  return (
    <group name="keycap-set">
      {caps.map((c, i) => (
        <mesh key={i} geometry={keycapGeometry(c.w, c.row)} material={c.m} position={[c.x, 0, c.z]} rotation={[0, c.r, 0]} />
      ))}
    </group>
  )
}

/** Suporte de headset em alumínio com apoio de silicone. */
export function HeadsetStand() {
  const res = useMemo(() => {
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 25.2, -1.6),
      new THREE.Vector3(0, 26.6, 0),
      new THREE.Vector3(0, 27.0, 3),
      new THREE.Vector3(0, 26.6, 6),
      new THREE.Vector3(0, 25.2, 7.6),
    ])
    return { pad: new THREE.TubeGeometry(arc, 40, 0.9, 16, false) }
  }, [])
  const mats = useMemo(
    () => [
      new THREE.MeshPhysicalMaterial({ color: '#3b4047', roughness: 0.32, metalness: 1 }),
      new THREE.MeshPhysicalMaterial({ color: '#15181b', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#d77b35', roughness: 0.5 }),
    ],
    [],
  )
  useDispose([...mats, res.pad])
  const [alu, silicone, amber] = mats
  return (
    <group name="headset-stand">
      <RoundedBox name="base" args={[13, 1.2, 13]} radius={0.5} smoothness={4} position={[0, 0.6, 0]} material={alu} />
      <mesh name="base-ring" position={[0, 1.22, 0]} rotation={[-Math.PI / 2, 0, 0]} material={amber}>
        <ringGeometry args={[1.25, 1.45, 40]} />
      </mesh>
      <mesh name="post" position={[0, 13, 0]} material={alu}>
        <cylinderGeometry args={[0.85, 1.0, 24, 32]} />
      </mesh>
      <RoundedBox name="arm" args={[2.4, 1.2, 9.6]} radius={0.45} smoothness={3} position={[0, 25.0, 3]} material={alu} />
      <mesh name="pad" geometry={res.pad} material={silicone} />
    </group>
  )
}
