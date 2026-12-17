import * as THREE from 'three'

/**
 * Âncoras dos hotspots: pontos presos a partes do modelo 3D. A cena projeta cada âncora na tela
 * a cada frame e grava a posição em `anchorScreen`; a camada HTML dos hotspots lê esse mapa.
 * Assim o texto acompanha a peça (inclusive na desmontagem) sem re-renderizar o React.
 */

export interface AnchorScreen {
  x: number
  y: number
  /** false quando o ponto está atrás da câmera ou fora da tela. */
  visible: boolean
  /** Profundidade de visualização (para ordenar e esmaecer). */
  depth: number
}

interface Anchor {
  object: THREE.Object3D
  local: THREE.Vector3
}

const anchors = new Map<string, Anchor>()
export const anchorScreen = new Map<string, AnchorScreen>()

export function registerAnchor(id: string, object: THREE.Object3D, local: [number, number, number]) {
  anchors.set(id, { object, local: new THREE.Vector3(...local) })
  return () => {
    if (anchors.get(id)?.object === object) anchors.delete(id)
  }
}

const v = new THREE.Vector3()
export function projectAnchors(camera: THREE.Camera, width: number, height: number) {
  for (const [id, a] of anchors) {
    if (!a.object.parent) continue
    v.copy(a.local)
    a.object.localToWorld(v)
    const depth = v.clone().applyMatrix4(camera.matrixWorldInverse).z
    v.project(camera)
    const visible = depth < 0 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && isShown(a.object)
    const s = anchorScreen.get(id) ?? { x: 0, y: 0, visible: false, depth: 0 }
    s.x = (v.x * 0.5 + 0.5) * width
    s.y = (-v.y * 0.5 + 0.5) * height
    s.visible = visible
    s.depth = -depth
    anchorScreen.set(id, s)
  }
}

function isShown(o: THREE.Object3D) {
  let p: THREE.Object3D | null = o
  while (p) {
    if (!p.visible) return false
    p = p.parent
  }
  return true
}
