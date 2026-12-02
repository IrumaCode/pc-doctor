import { useServiceStore } from '../../../state/serviceStore'
import { Lint } from '../../effects/Lint'
import { rectFrame } from '../../geometry'
import {
  frontFilterMesh,
  glass,
  powerLedOff,
  powerLedOn,
  rubber,
  steel,
  steelDark,
  topFilterMesh,
} from '../../materials'
import { useSurface } from '../../materials/surface'
import { Box, Cyl, Solid } from '../primitives'

// Gabinete ATX de torre media: 210 x 450 x 440 mm.
const W = 0.21
const H = 0.45
const D = 0.44
const T = 0.002

/** Indicador de encendido del frente: verde mientras el equipo está en marcha. */
function PowerLed() {
  const running = useServiceStore((s) => s.sim.machine.power.running)
  return (
    <mesh position={[0.07, 0.425, -D / 2 - 0.0015]} material={running ? powerLedOn : powerLedOff}>
      <boxGeometry args={[0.008, 0.003, 0.002]} />
    </mesh>
  )
}

export function Chassis() {
  return (
    <group>
      {/* Bandeja de la placa, piso, techo, trasera y frente */}
      <Box size={[T, H, D]} position={[-W / 2 + T / 2, H / 2, 0]} material={steel} />
      <Box size={[W, T, D]} position={[0, T / 2, 0]} material={steel} />
      <Box size={[W, T, D]} position={[0, H - T / 2, 0]} material={steel} />
      <Box size={[W, H, T]} position={[0, H / 2, D / 2 - T / 2]} material={steel} />
      <Box size={[W, H, T]} position={[0, H / 2, -D / 2 + T / 2]} material={steel} />

      {/* Marco del lado abierto, donde apoya el panel */}
      <Solid
        geometry={rectFrame(H, D, 0.012, 0.004)}
        position={[W / 2 - 0.002, H / 2, 0]}
        material={steelDark}
        outline={false}
      />

      {/* Bahía del disco duro */}
      <Box size={[0.112, T, 0.16]} position={[0, 0.05, -0.13]} material={steelDark} outline={false} />
      <Box size={[T, 0.05, 0.16]} position={[-0.056, 0.026, -0.13]} material={steelDark} outline={false} />
      <Box size={[0.112, T, 0.16]} position={[0, 0.084, -0.13]} material={steelDark} outline={false} />
      <Box size={[T, 0.036, 0.16]} position={[-0.056, 0.067, -0.13]} material={steelDark} outline={false} />

      {/* Punto de tierra: metal sin pintura para la pulsera ESD */}
      <Cyl
        radius={0.006}
        length={0.003}
        along="z"
        position={[0.06, 0.02, D / 2 - T - 0.0015]}
        material={steel}
      />

      <PowerLed />

      {/* Patas de goma */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Cyl
            key={`${sx}${sz}`}
            radius={0.014}
            length={0.012}
            position={[sx * 0.075, -0.006, sz * 0.18]}
            material={rubber}
          />
        )),
      )}
    </group>
  )
}

export function SidePanel() {
  const x = W / 2 + 0.003
  return (
    <group>
      <Solid geometry={rectFrame(H, D, 0.016, 0.004)} position={[x, H / 2, 0]} material={steelDark} />
      {/* El vidrio no intercepta el puntero: deja seleccionar lo de adentro. */}
      <mesh position={[x, H / 2, 0]} material={glass} raycast={() => null} renderOrder={2}>
        <boxGeometry args={[0.003, H - 0.03, D - 0.03]} />
      </mesh>
    </group>
  )
}

export function FrontFilter() {
  const mesh = useSurface(frontFilterMesh())
  const z = -D / 2 - 0.0035
  return (
    <group>
      <Solid
        geometry={rectFrame(0.37, 0.15, 0.008, 0.005)}
        rotation={[0, Math.PI / 2, 0]}
        position={[0, 0.24, z]}
        material={steelDark}
      />
      <mesh position={[0, 0.24, z]} rotation={[0, Math.PI, 0]} material={mesh}>
        <planeGeometry args={[0.136, 0.356]} />
      </mesh>
      <Lint size={[0.13, 0.35, 0.002]} position={[0, 0.24, z - 0.0015]} max={90} seed={11} />
    </group>
  )
}

export function TopFilter() {
  const mesh = useSurface(topFilterMesh())
  const y = H + 0.0025
  return (
    <group>
      <Solid
        geometry={rectFrame(0.31, 0.14, 0.008, 0.004)}
        rotation={[0, Math.PI / 2, Math.PI / 2]}
        position={[0, y, 0]}
        material={steelDark}
      />
      <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mesh}>
        <planeGeometry args={[0.126, 0.296]} />
      </mesh>
      <Lint size={[0.12, 0.002, 0.29]} position={[0, y + 0.0015, 0]} max={80} seed={23} />
    </group>
  )
}
