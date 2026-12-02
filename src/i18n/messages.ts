import type { PartId } from '../scene/catalog'
import type { ServiceMessages } from './serviceMessages'

export interface PartMessages {
  /** Nombre corto, como iría en la etiqueta de la pieza. */
  name: string
  /** Qué es y para qué sirve. */
  what: string
  /** Por dónde y cómo sale. */
  removal: string
}

export interface Messages {
  app: {
    name: string
    language: string
    /** Título de la pestaña del navegador. */
    title: string
  }
  scene: {
    label: string
    keyboardHelp: string
    loading: string
    unavailableTitle: string
    unavailableBody: string
  }
  view: {
    label: string
    assembled: string
    exploded: string
    thermal: string
  }
  camera: {
    label: string
    zoomIn: string
    zoomOut: string
    reset: string
  }
  list: {
    title: string
    hint: string
  }
  card: {
    emptyTitle: string
    emptyBody: string
    controlsTitle: string
    controls: readonly { action: string; how: string }[]
    whatTitle: string
    removalTitle: string
    blockedTitle: string
    blockedNone: string
    deselect: string
    /** Prefijo del aviso para lectores de pantalla al seleccionar. */
    selectedPrefix: string
  }
  parts: Record<PartId, PartMessages>
  service: ServiceMessages
}
