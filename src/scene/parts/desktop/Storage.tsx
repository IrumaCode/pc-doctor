import { aluminum, fr4, plastic, steel, sticker } from '../../materials'
import { Box, Cyl } from '../primitives'

/** Disco duro de 3.5 pulgadas, acostado en su bahía. */
export function Hdd() {
  return (
    <group position={[0, 0.066, -0.13]}>
      <Box size={[0.1016, 0.026, 0.147]} r={0.002} material={aluminum} />
      <Box size={[0.08, 0.0006, 0.1]} r={0.0002} position={[0, 0.0132, -0.006]} material={sticker} outline={false} />
      <Box size={[0.09, 0.0012, 0.1]} r={0.0004} position={[0, -0.0135, 0.01]} material={fr4} outline={false} />
      <Box size={[0.06, 0.009, 0.006]} r={0.001} position={[-0.012, -0.007, 0.0745]} material={plastic} outline={false} />
      {[-0.045, 0.045].map((z) => (
        <Cyl key={z} radius={0.003} length={0.001} along="x" position={[0.0509, -0.004, z]} material={steel} />
      ))}
    </group>
  )
}
