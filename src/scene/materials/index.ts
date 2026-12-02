import { Color, MeshStandardMaterial, RepeatWrapping, type Texture } from 'three'
import { createMatTexture, createMeshTexture, createTraceTexture } from './textures'

// Materiales compartidos por toda la escena. Estilo "maqueta técnica": PBR
// limpio, sin fotos. Los colores salen de la paleta del plan (sección 1).

const standard = (params: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
  new MeshStandardMaterial(params)

/** Acero pintado del chasis. */
export const steel = standard({ color: '#77838C', metalness: 0.65, roughness: 0.5 })
/** Acero oscuro: marcos, fuente, soportes. */
export const steelDark = standard({ color: '#2B3339', metalness: 0.6, roughness: 0.48 })
/** Aluminio cepillado de disipadores. */
export const aluminum = standard({ color: '#C9D0D5', metalness: 0.9, roughness: 0.36 })
export const aluminumDark = standard({ color: '#7E8990', metalness: 0.85, roughness: 0.42 })
/** Níquel de la tapa del procesador. */
export const nickel = standard({ color: '#D6DADC', metalness: 1, roughness: 0.24 })
/** Plástico negro mate de ventiladores y conectores. */
export const plastic = standard({ color: '#1A1E22', metalness: 0, roughness: 0.78 })
export const plasticGrey = standard({ color: '#3A4249', metalness: 0, roughness: 0.7 })
export const rubber = standard({ color: '#121416', metalness: 0, roughness: 0.95 })
/** Cobre de tubos de calor y bases. */
export const copper = standard({ color: '#C77B3A', metalness: 1, roughness: 0.3 })
/** Contactos dorados. */
export const gold = standard({ color: '#D9B45A', metalness: 1, roughness: 0.32 })
/** Sustrato FR4 liso, para cantos y placas pequeñas. */
export const fr4 = standard({ color: '#1E6B4A', metalness: 0.1, roughness: 0.55 })
/** Etiqueta de papel sobre una pieza. */
export const sticker = standard({ color: '#E6EBEF', metalness: 0, roughness: 0.9 })
/** Amarillo ESD: solo para advertencias. */
export const warning = standard({ color: '#F2C230', metalness: 0, roughness: 0.8 })
/** Funda de cable. */
export const sleeve = standard({ color: '#22272C', metalness: 0, roughness: 0.62 })
export const sleeveBlue = standard({ color: '#2F5F80', metalness: 0, roughness: 0.6 })
/** Vidrio templado del panel lateral. */
export const glass = standard({
  color: '#A9C2D1',
  metalness: 0,
  roughness: 0.08,
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
})

const pastes = new Map<number, MeshStandardMaterial>()
const PASTE_DRY = new Color('#B9A27A')
const PASTE_FRESH = new Color('#AEB5BB')

/** Pasta térmica sobre la tapa del procesador: de terrosa y seca a gris parejo. */
export function pasteMaterial(quality: number): MeshStandardMaterial {
  const key = Math.round(quality * 10)
  let material = pastes.get(key)
  if (!material) {
    material = standard({
      color: PASTE_DRY.clone().lerp(PASTE_FRESH, key / 10),
      metalness: 0.1,
      roughness: 0.95 - (key / 10) * 0.45,
    })
    pastes.set(key, material)
  }
  return material
}

/** Indicador de encendido: verde de estado correcto, sin brillo de neón. */
export const powerLedOn = standard({
  color: '#3FA877',
  emissive: '#3FA877',
  emissiveIntensity: 0.9,
  roughness: 0.4,
})
export const powerLedOff = standard({ color: '#1B2A22', roughness: 0.5 })

/** Pieza apartada porque tapa a la seleccionada: queda como silueta. */
export const ghost = standard({
  color: '#E6EBEF',
  metalness: 0,
  roughness: 0.6,
  transparent: true,
  opacity: 0.13,
  depthWrite: false,
})

function lazy<T>(make: () => T): () => T {
  let value: T | undefined
  return () => (value ??= make())
}

/** Cara de la placa base con pistas. Se crea al primer uso: necesita canvas. */
export const boardFace = lazy(() =>
  standard({ map: createTraceTexture(), metalness: 0.15, roughness: 0.5 }),
)

export const matSurface = lazy(() =>
  standard({
    map: createMatTexture(),
    metalness: 0,
    roughness: 0.86,
    transparent: true,
    alphaTest: 0.5,
  }),
)

function filterMesh(repeatX: number, repeatY: number): MeshStandardMaterial {
  const map: Texture = createMeshTexture()
  map.wrapS = RepeatWrapping
  map.wrapT = RepeatWrapping
  map.repeat.set(repeatX, repeatY)
  return standard({ map, metalness: 0.2, roughness: 0.7 })
}

export const frontFilterMesh = lazy(() => filterMesh(24, 58))
export const topFilterMesh = lazy(() => filterMesh(22, 48))
