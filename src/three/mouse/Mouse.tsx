import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'

/**
 * Mouse MG M1 (cm), procedural. Partes nomeadas: shell, split (divisão dos botões), wheel, side-buttons,
 * logo-line, feet. A frente (botões) aponta para +Z; origem no chão, no centro do corpo.
 *
 * A casca nasce de uma esfera deformada por funções analíticas; as divisões dos botões são tubos finos
 * que seguem a mesma superfície (surfaceY), por isso ficam coladas na casca sem textura.
 */
export type MouseFinishId = 'obsidian' | 'signal'

const L = 6.1 // meio comprimento
const W = 3.15 // meia largura
const H = 3.3 // altura máxima da casca acima da base
const LIFT = 0.32 // altura dos pés

const waist = (zn: number) => 1 - 0.075 * (1 - zn * zn)
const front = (zn: number) => 1 - 0.38 * Math.max(0, zn) ** 1.3
const hump = (zn: number) => 1 + 0.08 * Math.exp(-(((zn + 0.25) / 0.45) ** 2))

function shellGeometry() {
  const g = new THREE.SphereGeometry(1, 96, 64)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const nx = x * W * waist(z)
    const ny = y >= 0 ? Math.pow(y, 0.62) * H * front(z) * hump(z) : y * 0.28
    p.setXYZ(i, nx, ny + LIFT + 0.28, z * L)
  }
  g.computeVertexNormals()
  return g
}

/** Altura da casca em (x, z) — mesma deformação da geometria, invertida. */
function surfaceY(x: number, z: number) {
  const zn = z / L
  const xn = x / (W * waist(zn))
  const y0 = Math.sqrt(Math.max(0, 1 - xn * xn - zn * zn))
  return Math.pow(y0, 0.62) * H * front(zn) * hump(zn) + LIFT + 0.28
}

function groove(points: [number, number][], r = 0.03) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, surfaceY(x, z) + 0.004, z)))
  return new THREE.TubeGeometry(curve, 80, r, 6, false)
}

const PALETTE: Record<MouseFinishId, { shell: string; rough: number; wheel: string; wheelMetal: number }> = {
  obsidian: { shell: '#1b1e22', rough: 0.58, wheel: '#d77b35', wheelMetal: 0 },
  signal: { shell: '#c46a2a', rough: 0.62, wheel: '#b9c0c6', wheelMetal: 1 },
}

export function Mouse({ finish = 'obsidian' }: { finish?: MouseFinishId }) {
  const res = useMemo(() => {
    const zSplit = 1.25
    const splitPts: [number, number][] = []
    for (let i = 0; i <= 12; i++) splitPts.push([0, zSplit + (i / 12) * (L * 0.985 - zSplit)])
    const crossPts: [number, number][] = []
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      const x = (t * 2 - 1) * W * 0.9
      crossPts.push([x, zSplit - 0.25 * Math.cos(t * Math.PI - Math.PI / 2) ** 2])
    }
    const logoPts: [number, number][] = [
      [-0.5, -3.6],
      [0.5, -3.6],
    ]
    return {
      shell: shellGeometry(),
      split: groove(splitPts),
      cross: groove(crossPts),
      logo: groove(logoPts, 0.045),
      wheelY: surfaceY(0, 3.1) - 0.38,
    }
  }, [])
  const pal = PALETTE[finish]
  const mats = useMemo(
    () => ({
      shell: new THREE.MeshPhysicalMaterial({ color: pal.shell, roughness: pal.rough, clearcoat: 0.15, clearcoatRoughness: 0.6 }),
      groove: new THREE.MeshStandardMaterial({ color: '#07080a', roughness: 0.9 }),
      wheel: new THREE.MeshPhysicalMaterial({ color: pal.wheel, roughness: 0.45, metalness: pal.wheelMetal }),
      rubber: new THREE.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.85 }),
      logo: new THREE.MeshStandardMaterial({ color: finish === 'signal' ? '#141619' : '#d77b35', roughness: 0.5 }),
      feet: new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.35 }),
    }),
    [pal, finish],
  )
  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose())
    },
    [mats],
  )
  useEffect(
    () => () => {
      res.shell.dispose()
      res.split.dispose()
      res.cross.dispose()
      res.logo.dispose()
    },
    [res],
  )
  return (
    <group name="mouse">
      <mesh name="shell" geometry={res.shell} material={mats.shell} />
      <mesh name="split" geometry={res.split} material={mats.groove} />
      <mesh name="split-cross" geometry={res.cross} material={mats.groove} />
      <mesh name="logo-line" geometry={res.logo} material={mats.logo} />
      <group name="wheel" position={[0, res.wheelY, 3.1]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.wheel}>
          <cylinderGeometry args={[0.56, 0.56, 0.36, 40]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.rubber}>
          <torusGeometry args={[0.56, 0.05, 8, 40]} />
        </mesh>
      </group>
      <group name="side-buttons">
        {[0.2, 2.05].map((z) => {
          const x = -W * waist(z / L) * 0.97
          return (
            <RoundedBox key={z} args={[0.3, 0.55, 1.6]} radius={0.12} smoothness={3} position={[x, 2.0, z]} rotation={[0, 0, 0.32]} material={mats.rubber} />
          )
        })}
      </group>
      <group name="feet">
        {[
          [0, 0.16, 4.6, 2.6],
          [0, 0.16, -4.6, 2.6],
        ].map(([x, y, z, w], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} material={mats.feet}>
            <planeGeometry args={[w, 0.8]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
