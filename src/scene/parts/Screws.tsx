import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { memo, useMemo, useRef, useState } from 'react'
import { type Group, Quaternion, Vector3 } from 'three'
import { useServiceStore } from '../../state/serviceStore'
import { useReducedMotion } from '../../state/useReducedMotion'
import { canAct, useViewStore } from '../../state/viewStore'
import { screwToolFits } from '../../ui/offers'
import { PARTS, type PartId, type Vec3 } from '../catalog'
import { cylinder, roundedBox } from '../geometry'
import { plasticGrey, steel, steelDark } from '../materials'
import { HighlightContext } from '../rigs/highlight'
import { restingLift } from '../serviceView'
import { Box, Solid } from './primitives'
import { MAT, SCREW_SPOTS, matSlot } from './screwSpots'

const isPart = (id: string): id is PartId => id in PARTS
const UP = new Vector3(0, 1, 0)
/** Suelto sobre el tapete, el tornillo queda de pie, con la cabeza arriba. */
const UPRIGHT = new Quaternion()

/** Suavizado exponencial: arranca rápido y frena sin rebote. */
const FOLLOW = 14

interface ScrewProps {
  id: string
}

const Screw = memo(function Screw({ id }: ScrewProps) {
  const ref = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  const spot = SCREW_SPOTS[id]
  const reduced = useReducedMotion()
  const invalidate = useThree((s) => s.invalidate)

  const screw = useServiceStore((s) => s.sim.machine.screws[id])
  const matIndex = useServiceStore((s) => s.sim.session.mat.findIndex((m) => m.origin === id))
  const matLength = useServiceStore((s) => s.sim.session.mat.length)
  const resting = useServiceStore((s) => {
    const holder = s.sim.machine.screws[id]?.holds
    return holder && isPart(holder) ? restingLift(s.sim, holder) : 0
  })
  const mode = useViewStore((s) => s.mode)
  // Un tornillo puesto acompaña a su pieza, también en el diagrama explosionado.
  const lift =
    mode === 'exploded' && screw && isPart(screw.holds)
      ? Math.max(PARTS[screw.holds].travel, resting)
      : resting

  const thumb = screw?.thumb ?? false
  const orientation = useMemo(
    () => new Quaternion().setFromUnitVectors(UP, new Vector3(...(spot?.axis ?? [1, 0, 0]))),
    [spot],
  )

  const target = useMemo((): Vec3 => {
    if (!spot || !screw) return [0, 0, 0]
    if (screw.removed) return matSlot(matIndex >= 0 ? matIndex : matLength)
    const holder = isPart(screw.holds) ? PARTS[screw.holds] : null
    const axis = holder?.axis ?? [0, 0, 0]
    return [
      spot.position[0] + axis[0] * lift,
      spot.position[1] + axis[1] * lift,
      spot.position[2] + axis[2] * lift,
    ]
  }, [spot, screw, matIndex, matLength, lift])

  useFrame((_, delta) => {
    const group = ref.current
    if (!group) return
    const goal = new Vector3(...target)
    const distance = group.position.distanceTo(goal)
    if (distance < 1e-5) return
    if (reduced) group.position.copy(goal)
    else group.position.lerp(goal, 1 - Math.exp(-Math.min(delta, 0.1) * FOLLOW))
    // Gira mientras viaja: se desenrosca al salir y se enrosca al volver.
    group.rotateY(distance * 40 * (screw?.removed ? 1 : -1) * Math.min(delta, 0.1))
    invalidate()
  })

  if (!spot || !screw) return null

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 4) return
    event.stopPropagation()
    const view = useViewStore.getState()
    const service = useServiceStore.getState()
    const holder = isPart(screw.holds) ? screw.holds : null
    if (canAct(view.mode) && screwToolFits(service.sim, id, service.tool)) {
      service.dispatch({ verb: screw.removed ? 'screw' : 'unscrew', target: id, tool: service.tool })
    } else if (holder) {
      view.select(holder)
    }
  }

  const radius = thumb ? 0.007 : 0.0034
  const height = thumb ? 0.008 : 0.0024

  return (
    <group
      ref={ref}
      position={target}
      quaternion={screw.removed ? UPRIGHT : orientation}
      onClick={onClick}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      <HighlightContext.Provider value={hovered ? 1 : 0}>
        <Solid
          geometry={cylinder(radius, height, 16)}
          material={thumb ? steel : steelDark}
          position={[0, height / 2, 0]}
        />
        {!thumb && (
          <>
            <Box size={[radius * 1.3, 0.0006, 0.0006]} position={[0, height + 0.0002, 0]} material={plasticGrey} outline={false} r={0.0002} />
            <Box size={[0.0006, 0.0006, radius * 1.3]} position={[0, height + 0.0002, 0]} material={plasticGrey} outline={false} r={0.0002} />
          </>
        )}
      </HighlightContext.Provider>
    </group>
  )
})

/** Tapete magnético junto al gabinete: ahí quedan los tornillos sueltos. */
function MagneticMat() {
  return (
    <Solid
      geometry={roundedBox(MAT.size[0], MAT.thickness, MAT.size[1], 0.006)}
      material={steelDark}
      position={[MAT.origin[0], MAT.origin[1] + MAT.thickness / 2, MAT.origin[2]]}
      outline={false}
      raycast={() => null}
    />
  )
}

/** Todos los tornillos del motor, más el tapete donde se dejan. */
export function Screws() {
  const ids = useServiceStore((s) => Object.keys(s.sim.machine.screws).join(','))
  return (
    <>
      <MagneticMat />
      {ids.split(',').map((id) => (
        <Screw key={id} id={id} />
      ))}
    </>
  )
}
