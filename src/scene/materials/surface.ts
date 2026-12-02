import { useContext } from 'react'
import { Color, type Material, MeshStandardMaterial } from 'three'
import { thermalColor } from '../effects/thermalMap'
import { type Surface, SurfaceContext } from '../rigs/highlight'
import { ghost } from '.'

// Variantes de material según el estado de la pieza. Se cachean por nivel
// cuantizado: diez niveles de polvo y un grado de temperatura bastan, y así no
// se clona un material por cada malla.

const DUST_COLOR = new Color('#BDB7AA')
/** Por debajo de esto el polvo no se nota. */
const DUST_VISIBLE = 0.05

const dusty = new Map<string, MeshStandardMaterial>()
const thermal = new Map<number, MeshStandardMaterial>()

function dustyMaterial(base: MeshStandardMaterial, dust: number): MeshStandardMaterial {
  const level = Math.min(10, Math.round(dust * 10))
  const key = `${base.uuid}:${level}`
  let material = dusty.get(key)
  if (!material) {
    const t = level / 10
    material = base.clone()
    // El polvo aclara y apaga: sube la rugosidad y quita brillo metálico.
    material.color.lerp(DUST_COLOR, t * 0.6)
    material.roughness = base.roughness + (1 - base.roughness) * t * 0.8
    material.metalness = base.metalness * (1 - t * 0.7)
    dusty.set(key, material)
  }
  return material
}

function thermalMaterial(celsius: number): MeshStandardMaterial {
  const key = Math.round(celsius)
  let material = thermal.get(key)
  if (!material) {
    const color = new Color(thermalColor(key))
    material = new MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.75,
      metalness: 0,
    })
    thermal.set(key, material)
  }
  return material
}

export function surfaceMaterial(base: Material, surface: Surface): Material {
  if (surface.ghost) return ghost
  if (surface.temp !== null) return thermalMaterial(surface.temp)
  if (!(base instanceof MeshStandardMaterial) || surface.dust < DUST_VISIBLE) return base
  return dustyMaterial(base, surface.dust)
}

/** Material final de una malla dentro de una pieza. */
export function useSurface(base: Material): Material {
  return surfaceMaterial(base, useContext(SurfaceContext))
}
