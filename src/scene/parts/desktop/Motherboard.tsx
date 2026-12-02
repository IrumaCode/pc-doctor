import {
  aluminum,
  aluminumDark,
  boardFace,
  fr4,
  gold,
  nickel,
  plastic,
  plasticGrey,
  steel,
  sticker,
} from '../../materials'
import { useSurface } from '../../materials/surface'
import { Box, Cyl } from '../primitives'

// Placa ATX: 305 x 244 mm. La cara de componentes mira hacia +x.
const BOARD_X = -0.094
const FACE_X = BOARD_X + 0.001
const CENTER_Y = 0.27
const CENTER_Z = 0.075

const CAPACITORS: readonly (readonly [number, number])[] = [
  [0.385, 0.128],
  [0.385, 0.114],
  [0.372, 0.128],
  [0.298, 0.128],
  [0.298, 0.114],
  [0.285, 0.128],
  [0.39, 0.05],
  [0.39, 0.036],
]

export function Motherboard() {
  const face = useSurface(boardFace())
  return (
    <group>
      <Box size={[0.002, 0.305, 0.244]} position={[BOARD_X, CENTER_Y, CENTER_Z]} material={fr4} />
      <mesh
        position={[FACE_X + 0.0002, CENTER_Y, CENTER_Z]}
        rotation={[0, Math.PI / 2, 0]}
        material={face}
      >
        <planeGeometry args={[0.24, 0.301]} />
      </mesh>

      {/* Zócalo del procesador */}
      <Box size={[0.003, 0.054, 0.054]} position={[FACE_X + 0.0015, 0.34, 0.09]} material={steel} outline={false} />
      <Box size={[0.0032, 0.044, 0.044]} position={[FACE_X + 0.0016, 0.34, 0.09]} material={plasticGrey} outline={false} />

      {/* Cuatro ranuras DIMM */}
      {[0.02, 0.008, -0.004, -0.016].map((z) => (
        <Box
          key={z}
          size={[0.007, 0.14, 0.0065]}
          position={[FACE_X + 0.0035, 0.34, z]}
          material={z === 0.008 || z === -0.016 ? plasticGrey : plastic}
          outline={false}
        />
      ))}

      {/* Ranuras PCIe */}
      <Box size={[0.009, 0.007, 0.09]} position={[FACE_X + 0.0045, 0.229, 0.105]} material={plastic} outline={false} />
      <Box size={[0.009, 0.007, 0.09]} position={[FACE_X + 0.0045, 0.178, 0.105]} material={plastic} outline={false} />
      <Box size={[0.009, 0.007, 0.025]} position={[FACE_X + 0.0045, 0.146, 0.1375]} material={plastic} outline={false} />

      {/* Disipadores del regulador de voltaje y del chipset */}
      <Box size={[0.022, 0.075, 0.018]} r={0.003} position={[FACE_X + 0.011, 0.34, 0.145]} material={aluminum} outline={false} />
      <Box size={[0.02, 0.016, 0.07]} r={0.003} position={[FACE_X + 0.01, 0.4, 0.09]} material={aluminum} outline={false} />
      <Box size={[0.008, 0.044, 0.044]} r={0.003} position={[FACE_X + 0.004, 0.165, 0.0]} material={aluminumDark} outline={false} />

      {/* Bloque de puertos traseros */}
      <Box size={[0.034, 0.125, 0.03]} position={[FACE_X + 0.017, 0.348, 0.181]} material={steel} outline={false} />

      {/* Conectores de alimentación y SATA */}
      <Box size={[0.012, 0.054, 0.011]} position={[FACE_X + 0.006, 0.3, -0.04]} material={sticker} outline={false} />
      <Box size={[0.012, 0.013, 0.022]} position={[FACE_X + 0.006, 0.414, 0.15]} material={sticker} outline={false} />
      <Box size={[0.012, 0.03, 0.014]} position={[FACE_X + 0.006, 0.16, -0.04]} material={plastic} outline={false} />

      {/* Condensadores y pila */}
      {CAPACITORS.map(([y, z]) => (
        <Cyl
          key={`${y}:${z}`}
          radius={0.004}
          length={0.011}
          along="x"
          position={[FACE_X + 0.0055, y, z]}
          material={plastic}
        />
      ))}
      <Cyl radius={0.01} length={0.003} along="x" position={[FACE_X + 0.0015, 0.135, 0.06]} material={nickel} />
    </group>
  )
}

export function Cpu() {
  return (
    <group>
      <Box size={[0.0014, 0.042, 0.042]} r={0.0005} position={[-0.0895, 0.34, 0.09]} material={fr4} outline={false} />
      <Box size={[0.0035, 0.036, 0.036]} r={0.0012} position={[-0.0872, 0.34, 0.09]} material={nickel} />
    </group>
  )
}

interface RamProps {
  z: number
}

/** Módulo DIMM con disipador. Sale perpendicular a la placa. */
export function Ram({ z }: RamProps) {
  return (
    <group position={[0, 0.34, z]}>
      <Box size={[0.03, 0.133, 0.0013]} r={0.0005} position={[-0.071, 0, 0]} material={fr4} outline={false} />
      <Box size={[0.003, 0.126, 0.0014]} r={0.0004} position={[-0.0855, 0, 0]} material={gold} outline={false} />
      <Box size={[0.027, 0.131, 0.0045]} r={0.0012} position={[-0.0675, 0, 0]} material={aluminumDark} />
      <Box size={[0.004, 0.11, 0.0047]} r={0.001} position={[-0.0565, 0, 0]} material={aluminum} outline={false} />
    </group>
  )
}

export function M2() {
  const x = -0.0915
  return (
    <group position={[0, 0.262, 0.06]}>
      <Box size={[0.0012, 0.022, 0.08]} r={0.0004} position={[x, 0, 0]} material={fr4} />
      <Box size={[0.0012, 0.016, 0.014]} r={0.0003} position={[x + 0.0012, 0, 0.02]} material={plastic} outline={false} />
      <Box size={[0.0012, 0.016, 0.022]} r={0.0003} position={[x + 0.0012, 0, -0.004]} material={plastic} outline={false} />
      <Box size={[0.0006, 0.018, 0.03]} r={0.0002} position={[x + 0.001, 0, -0.024]} material={sticker} outline={false} />
      <Box size={[0.0014, 0.018, 0.004]} r={0.0003} position={[x, 0, 0.038]} material={gold} outline={false} />
      <Cyl radius={0.0028} length={0.003} along="x" position={[x + 0.0015, 0, -0.039]} material={steel} />
    </group>
  )
}
