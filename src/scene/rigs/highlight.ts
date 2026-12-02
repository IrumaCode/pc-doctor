import { createContext } from 'react'
import type { HighlightLevel } from '../../state/viewStore'
import type { PartId } from '../catalog'

/** Nivel de resaltado de la pieza que contiene a la malla actual. */
export const HighlightContext = createContext<HighlightLevel>(0)

/** Pieza a la que pertenece la malla actual. */
export const PartIdContext = createContext<PartId | null>(null)

/** Cómo se pinta la superficie de la pieza actual. */
export interface Surface {
  /** 0 limpia, 1 tapada. */
  dust: number
  /** Grados a pintar en termografía; `null` fuera de esa vista. */
  temp: number | null
  /** Translúcida porque tapa a la pieza seleccionada. */
  ghost: boolean
}

export const CLEAN: Surface = { dust: 0, temp: null, ghost: false }

export const SurfaceContext = createContext<Surface>(CLEAN)

/**
 * Contornos: lámina al señalar, cobre claro al seleccionar. El grosor va en
 * píxeles del lienzo, así se ve igual de cerca que de lejos.
 */
export const OUTLINE = {
  1: { color: '#E6EBEF', thickness: 3 },
  2: { color: '#F0A35E', thickness: 5 },
} as const
