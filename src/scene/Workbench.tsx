import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { NeutralToneMapping } from 'three'
import { prefersReducedMotion } from '../state/useReducedMotion'
import { useViewStore } from '../state/viewStore'
import { Desktop } from './Desktop'
import { Puffs } from './effects/Puffs'
import { Strap } from './effects/Strap'
import { Screws } from './parts/Screws'
import { matSurface } from './materials'
import { MAT_SIZE } from './materials/textures'
import { CameraRig } from './rigs/CameraRig'
import { CAMERA_LIMITS, CASE_Y, overview } from './rigs/views'

const BENCH = '#DCE2E7'
/** El tapete se corre hacia +x para que la vista explosionada quepa encima. */
const MAT_CENTER_X = 0.6

/** Banco claro, tapete ESD azul y sombras de contacto. Sin mapas de sombra. */
function Bench() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]} raycast={() => null}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color={BENCH} roughness={0.92} metalness={0} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[MAT_CENTER_X, 0, 0]}
        material={matSurface()}
        raycast={() => null}
      >
        <planeGeometry args={[MAT_SIZE.width, MAT_SIZE.depth]} />
      </mesh>
      <ContactShadows
        position={[MAT_CENTER_X, 0.0015, 0]}
        scale={[MAT_SIZE.width, MAT_SIZE.depth]}
        resolution={512}
        far={0.6}
        blur={2.2}
        opacity={0.55}
        color="#0E1820"
      />
    </>
  )
}

/** La lámpara del banco: una luz amplia desde arriba a la izquierda y relleno tenue. */
function Lamp() {
  return (
    <>
      <hemisphereLight args={['#FFFFFF', '#3C6E8F', 0.75]} />
      <directionalLight position={[1.4, 2.4, -0.6]} intensity={2.1} />
      <directionalLight position={[-1.2, 0.9, -1.6]} intensity={0.45} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#8E9AA3']} />
        <Lightformer form="rect" intensity={4} position={[2.5, 4, -1]} scale={[5, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} position={[-3, 1.5, -3]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#24577A" position={[0, -2, 0]} scale={[8, 8, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  )
}

/**
 * El único momento orquestado: al cargar, el equipo se abre en diagrama
 * explosionado y se vuelve a armar. Cualquier acción de la persona lo detiene.
 */
function Intro() {
  useEffect(() => {
    if (prefersReducedMotion()) return
    const { beginIntro, introStep, endIntro } = useViewStore.getState()
    beginIntro()
    const open = window.setTimeout(() => introStep('exploded'), 700)
    const close = window.setTimeout(() => {
      introStep('assembled')
      endIntro()
    }, 4600)
    return () => {
      window.clearTimeout(open)
      window.clearTimeout(close)
      endIntro()
    }
  }, [])
  return null
}

interface WorkbenchProps {
  onReady?: () => void
}

export default function Workbench({ onReady }: WorkbenchProps) {
  const [dpr, setDpr] = useState<number | [number, number]>([1, 2])
  const select = useViewStore((s) => s.select)

  return (
    <Canvas
      frameloop="demand"
      dpr={dpr}
      camera={{
        position: [...overview('assembled', 1.5).position],
        fov: CAMERA_LIMITS.fov,
        near: 0.05,
        far: 40,
      }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping
        onReady?.()
      }}
      onPointerMissed={() => select(null)}
    >
      <color attach="background" args={[BENCH]} />
      <fog attach="fog" args={[BENCH, 5, 14]} />
      <Lamp />
      <Bench />
      <group position={[0, CASE_Y, 0]}>
        <Desktop />
        <Screws />
        <Strap />
        <Puffs />
      </group>
      <CameraRig />
      <Intro />
      {/* Si el equipo no da la talla, se baja la resolución antes que los cuadros. */}
      <PerformanceMonitor onDecline={() => setDpr(1)} />
    </Canvas>
  )
}
