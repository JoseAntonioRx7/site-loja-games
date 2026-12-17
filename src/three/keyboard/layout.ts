/**
 * Layout 75% (82 teclas + knob). Unidades em "u" (1u = 1,905 cm, o passo padrão entre teclas).
 * Cada tecla sabe sua fileira (perfil esculpido), largura, legenda e o `KeyboardEvent.code`
 * correspondente: assim o teclado físico do visitante aciona a tecla 3D.
 */

export const U = 1.905 // cm
export type CapKind = 'alpha' | 'mod' | 'accent'

export interface KeyDef {
  id: number
  row: number
  /** Posição da borda esquerda e largura, em u. */
  x: number
  w: number
  legend: string
  code: string
  kind: CapKind
  /** Tecla elevada no capítulo de detalhes (revela o switch). */
  lift?: boolean
}

type RowItem = [legend: string, code: string, w?: number, kind?: CapKind, gapBefore?: number]

const ROWS: RowItem[][] = [
  [
    ['Esc', 'Escape', 1, 'accent'],
    ['F1', 'F1', 1, 'mod', 0.25], ['F2', 'F2', 1, 'mod'], ['F3', 'F3', 1, 'mod'], ['F4', 'F4', 1, 'mod'],
    ['F5', 'F5', 1, 'alpha', 0.25], ['F6', 'F6', 1, 'alpha'], ['F7', 'F7', 1, 'alpha'], ['F8', 'F8', 1, 'alpha'],
    ['F9', 'F9', 1, 'mod', 0.25], ['F10', 'F10', 1, 'mod'], ['F11', 'F11', 1, 'mod'], ['F12', 'F12', 1, 'mod'],
    ['Del', 'Delete', 1, 'mod', 0.25],
  ],
  [
    ['`', 'Backquote'], ['1', 'Digit1'], ['2', 'Digit2'], ['3', 'Digit3'], ['4', 'Digit4'], ['5', 'Digit5'], ['6', 'Digit6'],
    ['7', 'Digit7'], ['8', 'Digit8'], ['9', 'Digit9'], ['0', 'Digit0'], ['-', 'Minus'], ['=', 'Equal'],
    ['Backspace', 'Backspace', 2, 'mod'], ['Home', 'Home', 1, 'mod'],
  ],
  [
    ['Tab', 'Tab', 1.5, 'mod'], ['Q', 'KeyQ'], ['W', 'KeyW'], ['E', 'KeyE'], ['R', 'KeyR'], ['T', 'KeyT'], ['Y', 'KeyY'],
    ['U', 'KeyU'], ['I', 'KeyI'], ['O', 'KeyO'], ['P', 'KeyP'], ['[', 'BracketLeft'], [']', 'BracketRight'],
    ['\\', 'Backslash', 1.5, 'mod'], ['PgUp', 'PageUp', 1, 'mod'],
  ],
  [
    ['Caps', 'CapsLock', 1.75, 'mod'], ['A', 'KeyA'], ['S', 'KeyS'], ['D', 'KeyD'], ['F', 'KeyF'], ['G', 'KeyG'], ['H', 'KeyH'],
    ['J', 'KeyJ'], ['K', 'KeyK'], ['L', 'KeyL'], [';', 'Semicolon'], ["'", 'Quote'],
    ['Enter', 'Enter', 2.25, 'accent'], ['PgDn', 'PageDown', 1, 'mod'],
  ],
  [
    ['Shift', 'ShiftLeft', 2.25, 'mod'], ['Z', 'KeyZ'], ['X', 'KeyX'], ['C', 'KeyC'], ['V', 'KeyV'], ['B', 'KeyB'], ['N', 'KeyN'],
    ['M', 'KeyM'], [',', 'Comma'], ['.', 'Period'], ['/', 'Slash'],
    ['Shift', 'ShiftRight', 1.75, 'mod'], ['↑', 'ArrowUp', 1, 'mod'], ['End', 'End', 1, 'mod'],
  ],
  [
    ['Ctrl', 'ControlLeft', 1.25, 'mod'], ['Win', 'MetaLeft', 1.25, 'mod'], ['Alt', 'AltLeft', 1.25, 'mod'],
    ['', 'Space', 6.25, 'alpha'],
    ['Alt', 'AltRight', 1, 'mod'], ['Fn', 'Fn', 1, 'mod'], ['Ctrl', 'ControlRight', 1, 'mod'],
    ['←', 'ArrowLeft', 1, 'mod'], ['↓', 'ArrowDown', 1, 'mod'], ['→', 'ArrowRight', 1, 'mod'],
  ],
]

/** Distância vertical (em u) do centro de cada fileira até a borda de trás do plate. A fileira F fica 0,25u afastada. */
export const ROW_Z = [0.5, 1.75, 2.75, 3.75, 4.75, 5.75]
export const COLS = 16
export const DEPTH_U = 6.25
const LIFTED = new Set(['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD'])

export const KEYS: KeyDef[] = (() => {
  const out: KeyDef[] = []
  ROWS.forEach((row, r) => {
    let x = 0
    for (const [legend, code, w = 1, kind = 'alpha', gap = 0] of row) {
      x += gap
      out.push({ id: out.length, row: r, x, w, legend, code, kind, lift: LIFTED.has(code) })
      x += w
    }
  })
  return out
})()

/** Centro da tecla em cm, no espaço do plate (x para a direita, z para o usuário, origem no centro do plate). */
export function keyCenter(k: KeyDef): [number, number] {
  return [(k.x + k.w / 2 - COLS / 2) * U, (ROW_Z[k.row] - DEPTH_U / 2) * U]
}

/** Knob no canto superior direito (posição em u). */
export const KNOB = { x: 15.5, z: ROW_Z[0] }

/** Estabilizadores nas teclas largas (Backspace, Enter, Shift esquerdo, espaço). */
export const STABILIZED = new Set(['Backspace', 'Enter', 'ShiftLeft', 'Space'])

export const KEY_BY_CODE = new Map(KEYS.map((k) => [k.code, k]))
