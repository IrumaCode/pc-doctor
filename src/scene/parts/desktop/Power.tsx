import type { Material } from 'three'
import { useServiceStore } from '../../../state/serviceStore'
import type { Vec3 } from '../../catalog'
import { cableTube } from '../../geometry'
import { plastic, sleeve, sleeveBlue, steelDark, sticker, warning } from '../../materials'
import { Box, Solid } from '../primitives'

/** Fuente ATX. La etiqueta amarilla recuerda que no se abre. */
export function Psu() {
  return (
    <group>
      <Box size={[0.15, 0.086, 0.14]} r={0.003} position={[-0.02, 0.045, 0.145]} material={steelDark} />
      <Box size={[0.0008, 0.046, 0.092]} r={0.0003} position={[0.0553, 0.04, 0.145]} material={sticker} outline={false} />
      <Box size={[0.0009, 0.012, 0.092]} r={0.0003} position={[0.0553, 0.071, 0.145]} material={warning} outline={false} />
      <Box size={[0.11, 0.05, 0.004]} r={0.001} position={[-0.02, 0.045, 0.0735]} material={plastic} outline={false} />
    </group>
  )
}

interface CableProps {
  points: readonly Vec3[]
  radius: number
  material: Material
  plug: { size: Vec3; position: Vec3 }
}

/** Cable sobre una curva fija. Se anima el conjunto, no la física del cable. */
function Cable({ points, radius, material, plug }: CableProps) {
  return (
    <group>
      <Solid geometry={cableTube(points, radius)} material={material} />
      <Box size={plug.size} r={0.001} position={plug.position} material={plastic} />
    </group>
  )
}

const ATX: readonly Vec3[] = [
  [0, 0.05, 0.072],
  [0.005, 0.05, 0.02],
  [0, 0.1, -0.045],
  [-0.03, 0.2, -0.075],
  [-0.05, 0.285, -0.062],
  [-0.066, 0.3, -0.04],
]

const EPS: readonly Vec3[] = [
  [-0.07, 0.05, 0.072],
  [-0.085, 0.06, 0],
  [-0.09, 0.12, -0.055],
  [-0.092, 0.3, -0.058],
  [-0.092, 0.42, -0.05],
  [-0.088, 0.437, 0.02],
  [-0.074, 0.436, 0.12],
  [-0.066, 0.416, 0.15],
]

const PCIE: readonly Vec3[] = [
  [0.02, 0.06, 0.072],
  [0.05, 0.07, 0.03],
  [0.06, 0.13, -0.02],
  [0.05, 0.22, -0.045],
  [0.028, 0.268, -0.04],
  [0.008, 0.252, -0.03],
]

const SATA: readonly Vec3[] = [
  [-0.03, 0.066, -0.054],
  [-0.05, 0.09, -0.035],
  [-0.072, 0.13, -0.036],
  [-0.076, 0.158, -0.04],
]

export function CableAtx() {
  return (
    <Cable
      points={ATX}
      radius={0.007}
      material={sleeve}
      plug={{ size: [0.016, 0.056, 0.013], position: [-0.073, 0.3, -0.04] }}
    />
  )
}

/**
 * Recorrido del cable EPS cuando quedó mal acomodado: baja por delante del
 * ventilador del disipador y frena sus aspas (escenario E6).
 */
const EPS_IN_FAN: readonly Vec3[] = [
  [-0.07, 0.05, 0.072],
  [-0.085, 0.06, 0],
  [-0.06, 0.2, 0.03],
  [0.005, 0.31, 0.034],
  [-0.03, 0.39, 0.034],
  [-0.088, 0.437, 0.02],
  [-0.074, 0.436, 0.12],
  [-0.066, 0.416, 0.15],
]

export function CableEps() {
  const blocking = useServiceStore((s) =>
    Object.values(s.sim.machine.components).some((c) => c.fan?.obstructedBy === 'cable-eps'),
  )
  return (
    <Cable
      points={blocking ? EPS_IN_FAN : EPS}
      radius={0.0045}
      material={sleeve}
      plug={{ size: [0.014, 0.015, 0.024], position: [-0.074, 0.414, 0.15] }}
    />
  )
}

export function CablePcie() {
  return (
    <Cable
      points={PCIE}
      radius={0.0055}
      material={sleeve}
      plug={{ size: [0.024, 0.012, 0.014], position: [0.008, 0.2475, -0.03] }}
    />
  )
}

export function CableSata() {
  return (
    <Cable
      points={SATA}
      radius={0.003}
      material={sleeveBlue}
      plug={{ size: [0.008, 0.013, 0.007], position: [-0.078, 0.16, -0.04] }}
    />
  )
}
