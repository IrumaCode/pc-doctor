import { CanvasTexture, SRGBColorSpace } from 'three'

// Texturas dibujadas en canvas: nada de fotos ni de archivos externos.

/** Generador determinista, para que las pistas salgan iguales en cada carga. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvas2d(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D no disponible')
  return [canvas, ctx]
}

function finish(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Sustrato FR4 con pistas en ángulos de 45 grados, vías y serigrafía. */
export function createTraceTexture(): CanvasTexture {
  const W = 1024
  const H = 1280
  const [canvas, ctx] = canvas2d(W, H)
  const random = mulberry32(42)
  const GRID = 16

  ctx.fillStyle = '#1E6B4A'
  ctx.fillRect(0, 0, W, H)

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const directions: readonly (readonly [number, number])[] = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ]

  for (let i = 0; i < 190; i++) {
    let x = Math.floor(random() * (W / GRID)) * GRID
    let y = Math.floor(random() * (H / GRID)) * GRID
    let dir = Math.floor(random() * 4) * 2
    ctx.strokeStyle = random() > 0.5 ? '#2A8560' : '#267B58'
    ctx.lineWidth = random() > 0.8 ? 5 : 2.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    const start: [number, number] = [x, y]
    const segments = 2 + Math.floor(random() * 4)
    for (let s = 0; s < segments; s++) {
      const step = directions[dir]
      if (!step) break
      const length = (2 + Math.floor(random() * 9)) * GRID
      x += step[0] * length
      y += step[1] * length
      ctx.lineTo(x, y)
      // Las pistas solo giran 45 grados, como en una placa real.
      dir = (dir + (random() > 0.5 ? 1 : 7)) % 8
    }
    ctx.stroke()

    ctx.fillStyle = '#C9B26B'
    for (const [px, py] of [start, [x, y] as [number, number]]) {
      ctx.beginPath()
      ctx.arc(px, py, 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Serigrafía: contornos de componentes.
  ctx.strokeStyle = 'rgba(220, 232, 224, 0.55)'
  ctx.lineWidth = 2
  for (let i = 0; i < 46; i++) {
    const w = (1 + Math.floor(random() * 3)) * GRID
    const h = (1 + Math.floor(random() * 2)) * GRID
    const x = Math.floor(random() * ((W - w) / GRID)) * GRID
    const y = Math.floor(random() * ((H - h) / GRID)) * GRID
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6)
  }

  // Componentes de montaje superficial.
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(random() * (W / GRID)) * GRID
    const y = Math.floor(random() * (H / GRID)) * GRID
    ctx.fillStyle = random() > 0.5 ? '#14181B' : '#8C7B55'
    if (random() > 0.5) ctx.fillRect(x + 2, y + 5, 12, 6)
    else ctx.fillRect(x + 5, y + 2, 6, 12)
  }

  return finish(canvas)
}

export const MAT_SIZE = { width: 2.6, depth: 1.5 } as const

/** Tapete ESD: azul, con cuadrícula impresa de 5 cm y esquinas redondeadas. */
export function createMatTexture(): CanvasTexture {
  const PX_PER_M = 780
  const W = Math.round(MAT_SIZE.width * PX_PER_M)
  const H = Math.round(MAT_SIZE.depth * PX_PER_M)
  const [canvas, ctx] = canvas2d(W, H)
  const cell = 0.05 * PX_PER_M
  const corner = 0.04 * PX_PER_M

  ctx.beginPath()
  ctx.roundRect(0, 0, W, H, corner)
  ctx.clip()

  ctx.fillStyle = '#24577A'
  ctx.fillRect(0, 0, W, H)

  // Luz de la lámpara: un poco más clara hacia el centro del tapete.
  const pool = ctx.createRadialGradient(W * 0.45, H * 0.5, 0, W * 0.45, H * 0.5, W * 0.6)
  pool.addColorStop(0, 'rgba(255, 255, 255, 0.07)')
  pool.addColorStop(1, 'rgba(0, 0, 0, 0.12)')
  ctx.fillStyle = pool
  ctx.fillRect(0, 0, W, H)

  const margin = cell
  const cols = Math.round((W - margin * 2) / cell)
  const rows = Math.round((H - margin * 2) / cell)

  for (let c = 0; c <= cols; c++) {
    const major = c % 5 === 0
    ctx.strokeStyle = major ? 'rgba(214, 228, 238, 0.42)' : 'rgba(214, 228, 238, 0.17)'
    ctx.lineWidth = major ? 2.5 : 1.5
    const x = margin + c * cell
    ctx.beginPath()
    ctx.moveTo(x, margin)
    ctx.lineTo(x, margin + rows * cell)
    ctx.stroke()
  }
  for (let r = 0; r <= rows; r++) {
    const major = r % 5 === 0
    ctx.strokeStyle = major ? 'rgba(214, 228, 238, 0.42)' : 'rgba(214, 228, 238, 0.17)'
    ctx.lineWidth = major ? 2.5 : 1.5
    const y = margin + r * cell
    ctx.beginPath()
    ctx.moveTo(margin, y)
    ctx.lineTo(margin + cols * cell, y)
    ctx.stroke()
  }

  // Regla impresa en los bordes largos: una marca por centímetro.
  ctx.strokeStyle = 'rgba(214, 228, 238, 0.5)'
  ctx.lineWidth = 1.5
  const cm = 0.01 * PX_PER_M
  for (let i = 0; i <= cols * 5; i++) {
    const x = margin + i * cm
    const length = i % 10 === 0 ? cell * 0.42 : i % 5 === 0 ? cell * 0.3 : cell * 0.18
    ctx.beginPath()
    ctx.moveTo(x, margin - 5)
    ctx.lineTo(x, margin - 5 - length)
    ctx.moveTo(x, margin + rows * cell + 5)
    ctx.lineTo(x, margin + rows * cell + 5 + length)
    ctx.stroke()
  }

  return finish(canvas)
}

/** Malla fina de filtro de polvo, en mosaico. */
export function createMeshTexture(): CanvasTexture {
  const S = 64
  const [canvas, ctx] = canvas2d(S, S)
  ctx.fillStyle = '#22282D'
  ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = '#0B0E10'
  const step = 8
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      ctx.beginPath()
      ctx.arc(x + step / 2, y + step / 2, 2.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return finish(canvas)
}
