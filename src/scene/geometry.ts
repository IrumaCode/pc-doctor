import {
  type BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Vec3 } from './catalog'

// Geometrías con caché: muchas piezas comparten medidas, y así se crean una vez.

const cache = new Map<string, BufferGeometry>()

function cached<T extends BufferGeometry>(key: string, make: () => T): T {
  let geometry = cache.get(key)
  if (!geometry) {
    geometry = make()
    cache.set(key, geometry)
  }
  return geometry as T
}

/** Caja con cantos biselados. El radio se limita para piezas muy delgadas. */
export function roundedBox(width: number, height: number, depth: number, radius: number) {
  const r = Math.min(radius, Math.min(width, height, depth) * 0.45)
  return cached(
    `box:${width}:${height}:${depth}:${r}`,
    () => new RoundedBoxGeometry(width, height, depth, 2, r),
  )
}

/** Cilindro con el eje en Y. */
export function cylinder(radius: number, height: number, segments = 24) {
  return cached(
    `cyl:${radius}:${height}:${segments}`,
    () => new CylinderGeometry(radius, radius, height, segments),
  )
}

export function disc(radius: number, segments = 32) {
  return cached(`disc:${radius}:${segments}`, () => new CircleGeometry(radius, segments))
}

/** Marco de ventilador: cuadrado redondeado con la abertura circular, eje en Z. */
export function fanFrame(size: number, thickness: number) {
  return cached(`fan:${size}:${thickness}`, () => {
    const half = size / 2
    const corner = size * 0.09
    const shape = new Shape()
    shape.moveTo(-half + corner, -half)
    shape.lineTo(half - corner, -half)
    shape.quadraticCurveTo(half, -half, half, -half + corner)
    shape.lineTo(half, half - corner)
    shape.quadraticCurveTo(half, half, half - corner, half)
    shape.lineTo(-half + corner, half)
    shape.quadraticCurveTo(-half, half, -half, half - corner)
    shape.lineTo(-half, -half + corner)
    shape.quadraticCurveTo(-half, -half, -half + corner, -half)
    const hole = new Path()
    hole.absarc(0, 0, size * 0.465, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    const geometry = new ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 40,
    })
    geometry.translate(0, 0, -thickness / 2)
    return geometry
  })
}

/** Marco rectangular plano (como el de un panel), en el plano YZ, grosor en X. */
export function rectFrame(height: number, depth: number, border: number, thickness: number) {
  return cached(`frame:${height}:${depth}:${border}:${thickness}`, () => {
    const h = height / 2
    const d = depth / 2
    const shape = new Shape()
    shape.moveTo(-d, -h)
    shape.lineTo(d, -h)
    shape.lineTo(d, h)
    shape.lineTo(-d, h)
    shape.lineTo(-d, -h)
    const hole = new Path()
    hole.moveTo(-d + border, -h + border)
    hole.lineTo(-d + border, h - border)
    hole.lineTo(d - border, h - border)
    hole.lineTo(d - border, -h + border)
    hole.lineTo(-d + border, -h + border)
    shape.holes.push(hole)
    const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
    geometry.translate(0, 0, -thickness / 2)
    // La forma se dibuja en XY; se gira para que quede en YZ con el grosor en X.
    geometry.rotateY(Math.PI / 2)
    return geometry
  })
}

/** Cable como tubo sobre una curva fija. */
export function cableTube(points: readonly Vec3[], radius: number) {
  return cached(`tube:${radius}:${points.flat().join(',')}`, () => {
    const curve = new CatmullRomCurve3(
      points.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'catmullrom',
      0.35,
    )
    return new TubeGeometry(curve, 64, radius, 12)
  })
}
