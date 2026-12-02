import { useServiceStore } from '../../state/serviceStore'
import { cableTube } from '../geometry'
import { sleeve, steel } from '../materials'
import { Box, Solid } from '../parts/primitives'
import { CASE_Y } from '../rigs/views'

/**
 * Cordón de la pulsera antiestática: pinza en el punto de tierra del chasis y
 * el cordón saliendo por el lado abierto hacia el frente del banco.
 */
const CORD = [
  [0.06, 0.026, 0.205],
  [0.075, 0.05, 0.16],
  [0.13, 0.03, 0.05],
  [0.3, 0.004 - CASE_Y, -0.12],
  [0.5, 0.004 - CASE_Y, -0.42],
] as const

export function Strap() {
  const on = useServiceStore((s) => s.sim.session.esdStrapOn)
  if (!on) return null
  return (
    <group>
      <Box size={[0.014, 0.008, 0.012]} r={0.002} position={[0.06, 0.022, 0.21]} material={steel} outline={false} />
      <Solid geometry={cableTube(CORD, 0.0018)} material={sleeve} outline={false} raycast={() => null} />
    </group>
  )
}
