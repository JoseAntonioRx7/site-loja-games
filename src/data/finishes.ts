/**
 * Acabamentos demonstrativos dos três produtos. Sem three.js aqui: a interface (seletores, catálogo)
 * importa este arquivo e não pode puxar a biblioteca 3D para o pacote inicial.
 */

export type KeyboardFinishId = 'obsidian' | 'titanium' | 'signal'
export type HeadsetFinishId = 'graphite' | 'titanium' | 'signal'
export type ChairFinishId = 'graphite' | 'stone' | 'signal'

export interface FinishInfo<T extends string> {
  id: T
  label: string
  /** Cor da amostra no seletor. */
  swatch: string
}

export interface KeyboardPalette {
  case: string
  caseRough: number
  alpha: string
  mod: string
  accent: string
  legendAlpha: string
  legendMod: string
  legendAccent: string
  knob: string
}

export const KEYBOARD_FINISHES: (FinishInfo<KeyboardFinishId> & KeyboardPalette)[] = [
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatch: '#1d2126',
    case: '#3b4047',
    caseRough: 0.46,
    alpha: '#16191d',
    mod: '#2a2f35',
    accent: '#d77b35',
    legendAlpha: '#e6e3dc',
    legendMod: '#b9bdc2',
    legendAccent: '#111316',
    knob: '#d77b35',
  },
  {
    id: 'titanium',
    label: 'Titanium',
    swatch: '#8c959d',
    case: '#9aa2a9',
    caseRough: 0.42,
    alpha: '#e4e1da',
    mod: '#8c959d',
    accent: '#d77b35',
    legendAlpha: '#22262b',
    legendMod: '#15181b',
    legendAccent: '#15181b',
    knob: '#30353c',
  },
  {
    id: 'signal',
    label: 'Signal Amber',
    swatch: '#c86e2e',
    case: '#c46a2a',
    caseRough: 0.34,
    alpha: '#17191c',
    mod: '#282d33',
    accent: '#ece8e0',
    legendAlpha: '#d98a4c',
    legendMod: '#c9cdd1',
    legendAccent: '#17191c',
    knob: '#17191c',
  },
]

export interface HeadsetPalette {
  shell: string
  shellMetal: number
  shellRough: number
  frame: string
  pad: string
  accent: string
}

export const HEADSET_FINISHES: (FinishInfo<HeadsetFinishId> & HeadsetPalette)[] = [
  { id: 'graphite', label: 'Graphite', swatch: '#2a2f35', shell: '#23272c', shellMetal: 0.0, shellRough: 0.45, frame: '#8c959d', pad: '#1a1c1f', accent: '#d77b35' },
  { id: 'titanium', label: 'Titanium', swatch: '#a3abb2', shell: '#9ea6ad', shellMetal: 1, shellRough: 0.38, frame: '#3a4047', pad: '#26292d', accent: '#d77b35' },
  { id: 'signal', label: 'Signal Amber', swatch: '#c86e2e', shell: '#c46a2a', shellMetal: 1, shellRough: 0.36, frame: '#1f2327', pad: '#17191b', accent: '#ece8e0' },
]

export interface ChairPalette {
  fabric: string
  panel: string
  stitch: string
  frame: string
}

export const CHAIR_FINISHES: (FinishInfo<ChairFinishId> & ChairPalette)[] = [
  { id: 'graphite', label: 'Graphite', swatch: '#2b2f34', fabric: '#2b2f34', panel: '#1b1e22', stitch: '#d77b35', frame: '#3a4047' },
  { id: 'stone', label: 'Stone', swatch: '#8a8780', fabric: '#8c8982', panel: '#5d5b56', stitch: '#2a2d31', frame: '#9aa2a9' },
  { id: 'signal', label: 'Signal Amber', swatch: '#b8642a', fabric: '#1f2226', panel: '#b8642a', stitch: '#ece8e0', frame: '#22262b' },
]

export const keyboardFinish = (id: KeyboardFinishId) => KEYBOARD_FINISHES.find((f) => f.id === id) ?? KEYBOARD_FINISHES[0]
export const headsetFinish = (id: HeadsetFinishId) => HEADSET_FINISHES.find((f) => f.id === id) ?? HEADSET_FINISHES[0]
export const chairFinish = (id: ChairFinishId) => CHAIR_FINISHES.find((f) => f.id === id) ?? CHAIR_FINISHES[0]

/** Nome legível de um acabamento (os ids repetidos entre produtos têm o mesmo nome). */
export const finishLabel = (id?: string) =>
  id ? ([...KEYBOARD_FINISHES, ...HEADSET_FINISHES, ...CHAIR_FINISHES] as FinishInfo<string>[]).find((f) => f.id === id)?.label ?? id : undefined
