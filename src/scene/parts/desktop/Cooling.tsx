import { useLayoutEffect, useRef } from 'react'
import { type InstancedMesh, Object3D } from 'three'
import type { Vec3 } from '../../catalog'
import { roundedBox } from '../../geometry'
import { Lint } from '../../effects/Lint'
import { aluminum, aluminumDark, copper } from '../../materials'
import { useSurface } from '../../materials/surface'
import { Box, Cyl, Fan } from '../primitives'

const CPU_Y = 0.34
const CPU_Z = 0.09

const FIN_COUNT = 34
const FIN_FROM = -0.052
const FIN_TO = 0.052

/** Aletas del disipador: una sola malla instanciada. */
function Fins() {
  const ref = useRef<InstancedMesh>(null)
  const material = useSurface(aluminum)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new Object3D()
    for (let i = 0; i < FIN_COUNT; i++) {
      dummy.position.set(FIN_FROM + ((FIN_TO - FIN_FROM) * i) / (FIN_COUNT - 1), CPU_Y, CPU_Z)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])

  return (
    <>
      <instancedMesh
        ref={ref}
        args={[roundedBox(0.0007, 0.12, 0.05, 0.0003), undefined, FIN_COUNT]}
        material={material}
      />
      <Lint size={[0.105, 0.12, 0.004]} position={[0, CPU_Y, CPU_Z - 0.026]} max={80} seed={7} />
    </>
  )
}

const PIPES: readonly (readonly [number, number])[] = [
  [-0.013, -0.013],
  [-0.013, 0.013],
  [0.013, -0.013],
  [0.013, 0.013],
]

/** Disipador de torre: base de cobre, tubos de calor, aletas y ventilador. */
export function Cooler() {
  return (
    <group>
      <Box size={[0.008, 0.042, 0.042]} r={0.001} position={[-0.0815, CPU_Y, CPU_Z]} material={copper} />
      <Box size={[0.012, 0.06, 0.03]} r={0.002} position={[-0.0715, CPU_Y, CPU_Z]} material={aluminumDark} />
      {PIPES.map(([dy, dz]) => (
        <Cyl
          key={`${dy}:${dz}`}
          radius={0.003}
          length={0.142}
          along="x"
          position={[-0.0115, CPU_Y + dy, CPU_Z + dz]}
          material={copper}
        />
      ))}
      <Fins />
      <Box size={[0.0022, 0.122, 0.052]} r={0.0008} position={[0.0548, CPU_Y, CPU_Z]} material={aluminumDark} />
      <Fan size={0.12} thickness={0.025} position={[0, CPU_Y, CPU_Z - 0.025 - 0.0125]} />
    </group>
  )
}

interface CaseFanProps {
  position: Vec3
}

/** Ventilador de gabinete de 120 mm, con el eje de frente a atrás. */
export function CaseFan({ position }: CaseFanProps) {
  return <Fan size={0.12} thickness={0.025} blades={9} position={position} />
}
