import { createContext } from 'react'
import type { HighlightLevel } from '../../state/viewStore'

/** Nivel de resaltado de la pieza que contiene a la malla actual. */
export const HighlightContext = createContext<HighlightLevel>(0)

/**
 * Contornos: lámina al señalar, cobre claro al seleccionar. El grosor va en
 * píxeles del lienzo, así se ve igual de cerca que de lejos.
 */
export const OUTLINE = {
  1: { color: '#E6EBEF', thickness: 3 },
  2: { color: '#F0A35E', thickness: 5 },
} as const
