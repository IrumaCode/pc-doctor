import { create } from 'zustand'
import { PARTS, type PartId } from '../scene/catalog'
import type { ThermalSet } from '../scene/effects/thermalMap'

/**
 * Cómo se mira el equipo. `exploded` es solo un diagrama para leer: no cambia
 * el estado físico. `thermal` pinta la última medición con el gradiente.
 */
export type ViewMode = 'assembled' | 'exploded' | 'thermal'

export interface ViewState {
  mode: ViewMode
  thermalSet: ThermalSet
  hoveredId: PartId | null
  selectedId: PartId | null
  /** La secuencia de entrada sigue corriendo y nadie la ha interrumpido. */
  introActive: boolean
  hover: (id: PartId | null) => void
  select: (id: PartId | null) => void
  setMode: (mode: ViewMode) => void
  toggleMode: () => void
  setThermalSet: (set: ThermalSet) => void
  beginIntro: () => void
  /** Paso automático de la entrada: se ignora si la persona ya tomó el control. */
  introStep: (mode: ViewMode) => void
  endIntro: () => void
}

export const useViewStore = create<ViewState>((set, get) => ({
  mode: 'assembled',
  thermalSet: 'after',
  hoveredId: null,
  selectedId: null,
  introActive: false,
  hover: (id) => set({ hoveredId: id }),
  select: (id) => set({ selectedId: id, introActive: false }),
  setMode: (mode) => set({ mode, introActive: false }),
  toggleMode: () =>
    set({ mode: get().mode === 'exploded' ? 'assembled' : 'exploded', introActive: false }),
  setThermalSet: (thermalSet) => set({ thermalSet }),
  beginIntro: () => set({ introActive: true }),
  introStep: (mode) => {
    if (get().introActive) set({ mode })
  },
  endIntro: () => set({ introActive: false }),
}))

/** En el diagrama explosionado solo se mira; las acciones se hacen en las otras vistas. */
export const canAct = (mode: ViewMode): boolean => mode !== 'exploded'

/**
 * La pieza tapa a la seleccionada. No se mueve, porque el motor manda sobre la
 * posición física: solo se vuelve translúcida para dejar ver.
 */
export function isBlocking(
  state: Pick<ViewState, 'mode' | 'selectedId'>,
  id: PartId,
): boolean {
  return (
    state.mode !== 'exploded' &&
    state.selectedId !== null &&
    PARTS[state.selectedId].blockedBy.includes(id)
  )
}

export type HighlightLevel = 0 | 1 | 2

/** Nivel de resaltado de una pieza: 2 seleccionada, 1 señalada, 0 ninguna. */
export function highlightLevel(
  state: Pick<ViewState, 'hoveredId' | 'selectedId'>,
  id: PartId,
): HighlightLevel {
  if (state.selectedId === id) return 2
  if (state.hoveredId === id) return 1
  return 0
}
