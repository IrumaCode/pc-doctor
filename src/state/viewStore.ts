import { create } from 'zustand'
import { PARTS, type PartId } from '../scene/catalog'

export type ViewMode = 'assembled' | 'exploded'

/** Cuánto se aparta, como máximo, una pieza que tapa a la seleccionada. */
export const BLOCKER_LIFT = 0.18

export interface ViewState {
  mode: ViewMode
  hoveredId: PartId | null
  selectedId: PartId | null
  /** La secuencia de entrada sigue corriendo y nadie la ha interrumpido. */
  introActive: boolean
  hover: (id: PartId | null) => void
  select: (id: PartId | null) => void
  setMode: (mode: ViewMode) => void
  toggleMode: () => void
  beginIntro: () => void
  /** Paso automático de la entrada: se ignora si la persona ya tomó el control. */
  introStep: (mode: ViewMode) => void
  endIntro: () => void
}

export const useViewStore = create<ViewState>((set, get) => ({
  mode: 'assembled',
  hoveredId: null,
  selectedId: null,
  introActive: false,
  hover: (id) => set({ hoveredId: id }),
  select: (id) => set({ selectedId: id, introActive: false }),
  setMode: (mode) => set({ mode, introActive: false }),
  toggleMode: () =>
    set({ mode: get().mode === 'assembled' ? 'exploded' : 'assembled', introActive: false }),
  beginIntro: () => set({ introActive: true }),
  introStep: (mode) => {
    if (get().introActive) set({ mode })
  },
  endIntro: () => set({ introActive: false }),
}))

/** La pieza tapa a la seleccionada: se aparta y se vuelve translúcida. */
export function isBlocking(
  state: Pick<ViewState, 'mode' | 'selectedId'>,
  id: PartId,
): boolean {
  return (
    state.mode === 'assembled' &&
    state.selectedId !== null &&
    PARTS[state.selectedId].blockedBy.includes(id)
  )
}

/**
 * Distancia que una pieza debe estar desplazada por su eje en el estado dado:
 * su recorrido completo en vista explosionada, un apartado corto si tapa a la
 * pieza seleccionada, y cero en cualquier otro caso.
 */
export function liftDistance(
  state: Pick<ViewState, 'mode' | 'selectedId'>,
  id: PartId,
): number {
  const { travel } = PARTS[id]
  if (state.mode === 'exploded') return travel
  return isBlocking(state, id) ? Math.min(travel, BLOCKER_LIFT) : 0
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
