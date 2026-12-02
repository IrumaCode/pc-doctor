import { Outlines } from '@react-three/drei'
import { type ThreeElements, useFrame, useThree } from '@react-three/fiber'
import { useContext, useRef } from 'react'
import type { BufferGeometry, Group, Material } from 'three'
import { useServiceStore } from '../../state/serviceStore'
import { useReducedMotion } from '../../state/useReducedMotion'
import type { Vec3 } from '../catalog'
import { Lint } from '../effects/Lint'
import { cylinder, fanFrame, roundedBox } from '../geometry'
import { aluminumDark, plastic, plasticGrey } from '../materials'
import { useSurface } from '../materials/surface'
import { HighlightContext, OUTLINE, PartIdContext } from '../rigs/highlight'
import { fanSpeed } from '../serviceView'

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

/** Malla de una pieza: toma polvo, termografía o transparencia según su estado. */
export function Solid({ geometry, material, outline = true, children, ...props }: SolidProps) {
  const surface = useSurface(material)
  return (
    <mesh geometry={geometry} material={surface} {...props}>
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

/** Vueltas por segundo de un ventilador a plena velocidad, a ojo. */
const FULL_SPEED = 9

/** Gira las aspas según las vueltas que el motor le da al ventilador de la pieza. */
function useSpin(ref: React.RefObject<Group | null>) {
  const id = useContext(PartIdContext)
  const speed = useServiceStore((s) => (id ? fanSpeed(s.sim, id) : 0))
  const reduced = useReducedMotion()
  const invalidate = useThree((s) => s.invalidate)
  useFrame((_, delta) => {
    if (!ref.current || speed === 0 || reduced) return
    ref.current.rotation.z -= Math.min(delta, 0.1) * speed * FULL_SPEED * Math.PI * 2
    invalidate()
  })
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
  const rotor = useRef<Group>(null)
  useSpin(rotor)
  return (
    <group position={position} rotation={rotation}>
      <Solid geometry={fanFrame(size, thickness)} material={plastic} />
      <group ref={rotor}>
        <Cyl radius={hub} length={thickness * 0.72} along="z" material={plasticGrey} />
        <Cyl radius={hub * 0.72} length={thickness * 0.76} along="z" material={aluminumDark} />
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
      <Lint size={[size * 0.8, size * 0.8, thickness * 0.6]} max={70} seed={Math.round(size * 1000)} />
    </group>
  )
}
