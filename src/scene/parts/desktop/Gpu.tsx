import { aluminum, aluminumDark, copper, fr4, gold, plastic, steel } from '../../materials'
import { Box, Cyl, Fan } from '../primitives'

const X = -0.035
const Z = 0.0725

/** Tarjeta gráfica: circuito arriba, disipador y dos ventiladores hacia abajo. */
export function Gpu() {
  return (
    <group>
      <Box size={[0.105, 0.0016, 0.235]} r={0.0005} position={[X - 0.0015, 0.229, Z]} material={fr4} outline={false} />
      <Box size={[0.004, 0.0017, 0.085]} r={0.0004} position={[-0.0895, 0.229, 0.105]} material={gold} outline={false} />
      <Box size={[0.108, 0.002, 0.238]} r={0.0008} position={[X, 0.2318, Z]} material={aluminumDark} />
      <Box size={[0.108, 0.034, 0.238]} r={0.006} position={[X, 0.211, Z]} material={plastic} />
      <Box size={[0.0016, 0.007, 0.19]} r={0.0006} position={[X + 0.0542, 0.218, Z]} material={aluminum} outline={false} />
      <Cyl radius={0.003} length={0.17} along="z" position={[X + 0.053, 0.203, Z]} material={copper} />

      <Fan size={0.09} thickness={0.008} blades={9} position={[X, 0.1935, Z + 0.06]} rotation={[Math.PI / 2, 0, 0]} />
      <Fan size={0.09} thickness={0.008} blades={9} position={[X, 0.1935, Z - 0.06]} rotation={[Math.PI / 2, 0, 0]} />

      {/* Soporte trasero y conector de alimentación */}
      <Box size={[0.12, 0.04, 0.0012]} r={0.0004} position={[X + 0.004, 0.213, Z + 0.1196]} material={steel} outline={false} />
      <Box size={[0.024, 0.01, 0.014]} r={0.001} position={[0.008, 0.2375, -0.03]} material={plastic} outline={false} />
    </group>
  )
}
