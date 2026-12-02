import type { Vec3 } from '../catalog'
import { CASE_Y } from '../rigs/views'

// Dónde va cada tornillo del motor en la escena y hacia dónde sale. Una prueba
// vigila que todo tornillo del motor tenga su sitio aquí.

export interface ScrewSpot {
  position: Vec3
  /** Hacia dónde mira la cabeza: por ahí sale el tornillo. */
  axis: Vec3
}

const X: Vec3 = [1, 0, 0]
const BACK: Vec3 = [0, 0, 1]
const FRONT: Vec3 = [0, 0, -1]

const spot = (position: Vec3, axis: Vec3 = X): ScrewSpot => ({ position, axis })

/** Cuatro esquinas de un ventilador de 120 mm, en el orden de los ids. */
const fanCorners = (y: number, z: number, axis: Vec3): ScrewSpot[] =>
  [
    [-0.0525, y + 0.0525],
    [0.0525, y + 0.0525],
    [0.0525, y - 0.0525],
    [-0.0525, y - 0.0525],
  ].map(([x = 0, cy = 0]) => spot([x, cy, z], axis))

const board: ScrewSpot[] = [0.4, 0.27, 0.14].flatMap((y) =>
  [-0.035, 0.075, 0.185].map((z) => spot([-0.0915, y, z])),
)

const numbered = (holder: string, spots: ScrewSpot[]): [string, ScrewSpot][] =>
  spots.map((s, i) => [`${holder}-${i + 1}`, s])

export const SCREW_SPOTS: Readonly<Record<string, ScrewSpot>> = Object.fromEntries([
  ...numbered('side-panel', [spot([0.114, 0.1, 0.212]), spot([0.114, 0.35, 0.212])]),
  // Esquinas del soporte del disipador: 1 arriba al frente, 2 arriba atrás,
  // 3 abajo atrás, 4 abajo al frente. En cruz: 1, 3, 2, 4.
  ...numbered('cooler', [
    spot([-0.079, 0.372, 0.058]),
    spot([-0.079, 0.372, 0.122]),
    spot([-0.079, 0.308, 0.122]),
    spot([-0.079, 0.308, 0.058]),
  ]),
  ...numbered('gpu', [spot([0.022, 0.236, 0.195])]),
  ...numbered('psu', [
    spot([-0.085, 0.078, 0.2215], BACK),
    spot([0.045, 0.078, 0.2215], BACK),
    spot([0.045, 0.012, 0.2215], BACK),
    spot([-0.085, 0.012, 0.2215], BACK),
  ]),
  ...numbered('m2', [spot([-0.0895, 0.262, 0.021])]),
  ...numbered('hdd', [spot([0.0525, 0.062, -0.175]), spot([0.0525, 0.062, -0.085])]),
  ...numbered('fan-front', fanCorners(0.3, -0.2225, FRONT)),
  ...numbered('fan-rear', fanCorners(0.34, 0.2225, BACK)),
  ...numbered('motherboard', board),
])

/**
 * Tapete magnético sobre el banco, en coordenadas del gabinete (que está
 * levantado `CASE_Y` por las patas): centro, medidas y cuadrícula.
 */
export const MAT = {
  origin: [0.3, -CASE_Y, -0.34] as Vec3,
  size: [0.16, 0.11] as const,
  thickness: 0.004,
  columns: 7,
  step: 0.019,
} as const

/** Posición de la ranura `index` del tapete magnético. */
export function matSlot(index: number): Vec3 {
  const col = index % MAT.columns
  const row = Math.floor(index / MAT.columns)
  return [
    MAT.origin[0] - MAT.size[0] / 2 + 0.022 + col * MAT.step,
    MAT.origin[1] + MAT.thickness,
    MAT.origin[2] - MAT.size[1] / 2 + 0.02 + row * MAT.step,
  ]
}
