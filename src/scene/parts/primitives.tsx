import { Outlines } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { useContext } from 'react'
import type { BufferGeometry, Material } from 'three'
import type { Vec3 } from '../catalog'
import { cylinder, fanFrame, roundedBox } from '../geometry'
import { aluminumDark, plastic, plasticGrey } from '../materials'
import { HighlightContext, OUTLINE } from '../rigs/highlight'

type MeshProps = Omit<ThreeElements['mesh'], 'geometry' | 'material' | 'args'>

/** Contorno de la pieza señalada o seleccionada. Sin brillo ni bloom. */
function Contour() {
  const level = useContext(HighlightContext)
  if (level === 0) return null
  const { color, thickness } = OUTLINE[level]
  return <Outlines color={color} thickness={thickness} toneMapped={false} />
}

interface SolidProps extends MeshProps {
  geometry: BufferGeometry
  material: Material
  /** Los detalles pequeños no llevan contorno: lo carga el cuerpo de la pieza. */
  outline?: boolean
}

export function Solid({ geometry, material, outline = true, children, ...props }: SolidProps) {
  return (
    <mesh geometry={geometry} material={material} {...props}>
      {outline && <Contour />}
      {children}
    </mesh>
  )
}

interface BoxProps extends MeshProps {
  size: Vec3
  material: Material
  /** Radio del bisel. */
  r?: number
  outline?: boolean
}

export function Box({ size, r = 0.0015, ...props }: BoxProps) {
  return <Solid geometry={roundedBox(size[0], size[1], size[2], r)} {...props} />
}

interface CylProps extends MeshProps {
  radius: number
  length: number
  material: Material
  /** Eje del cilindro. */
  along?: 'x' | 'y' | 'z'
  outline?: boolean
}

const AXIS_ROTATION = {
  x: [0, 0, Math.PI / 2],
  y: [0, 0, 0],
  z: [Math.PI / 2, 0, 0],
} as const satisfies Record<string, Vec3>

export function Cyl({ radius, length, along = 'y', outline = false, ...props }: CylProps) {
  return (
    <Solid
      geometry={cylinder(radius, length)}
      rotation={AXIS_ROTATION[along]}
      outline={outline}
      {...props}
    />
  )
}

interface FanProps {
  /** Lado del marco. */
  size: number
  thickness: number
  blades?: number
  position?: Vec3
  rotation?: Vec3
}

/** Ventilador axial con el eje en Z local: marco, cubo y aspas inclinadas. */
export function Fan({ size, thickness, blades = 7, position, rotation }: FanProps) {
  const hub = size * 0.17
  return (
    <group position={position} rotation={rotation}>
      <Solid geometry={fanFrame(size, thickness)} material={plastic} />
      <Cyl radius={hub} length={thickness * 0.72} along="z" material={plasticGrey} />
      <Cyl
        radius={hub * 0.72}
        length={thickness * 0.76}
        along="z"
        material={aluminumDark}
      />
      {Array.from({ length: blades }, (_, i) => (
        <group key={i} rotation={[0, 0, (i / blades) * Math.PI * 2]}>
          <Box
            size={[size * 0.28, size * 0.19, 0.0016]}
            r={0.0006}
            position={[size * 0.3, 0, 0]}
            rotation={[0.6, 0, 0.35]}
            material={plasticGrey}
            outline={false}
          />
        </group>
      ))}
    </group>
  )
}
