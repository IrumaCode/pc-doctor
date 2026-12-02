import { beforeEach, describe, expect, it } from 'vitest'
import { PARTS } from '../scene/catalog'
import {
  BLOCKER_LIFT,
  highlightLevel,
  isBlocking,
  liftDistance,
  useViewStore,
} from './viewStore'

const initial = useViewStore.getState()

beforeEach(() => {
  useViewStore.setState(initial, true)
})

describe('estado de vista', () => {
  it('arranca armado y sin selección', () => {
    const s = useViewStore.getState()
    expect(s.mode).toBe('assembled')
    expect(s.selectedId).toBeNull()
    expect(s.hoveredId).toBeNull()
  })

  it('alterna entre armado y explosionado', () => {
    useViewStore.getState().toggleMode()
    expect(useViewStore.getState().mode).toBe('exploded')
    useViewStore.getState().toggleMode()
    expect(useViewStore.getState().mode).toBe('assembled')
  })

  it('selecciona y suelta una pieza', () => {
    useViewStore.getState().select('gpu')
    expect(useViewStore.getState().selectedId).toBe('gpu')
    useViewStore.getState().select(null)
    expect(useViewStore.getState().selectedId).toBeNull()
  })
})

describe('secuencia de entrada', () => {
  it('avanza sola mientras nadie interviene', () => {
    const s = useViewStore.getState()
    s.beginIntro()
    s.introStep('exploded')
    expect(useViewStore.getState().mode).toBe('exploded')
    s.introStep('assembled')
    expect(useViewStore.getState().mode).toBe('assembled')
  })

  it('se detiene si la persona cambia la vista', () => {
    const s = useViewStore.getState()
    s.beginIntro()
    s.introStep('exploded')
    s.setMode('exploded')
    s.introStep('assembled')
    expect(useViewStore.getState().mode).toBe('exploded')
  })

  it('se detiene si la persona selecciona una pieza', () => {
    const s = useViewStore.getState()
    s.beginIntro()
    s.introStep('exploded')
    s.select('cpu')
    s.introStep('assembled')
    expect(useViewStore.getState().mode).toBe('exploded')
  })

  it('no hace nada después de terminar', () => {
    const s = useViewStore.getState()
    s.beginIntro()
    s.endIntro()
    s.introStep('exploded')
    expect(useViewStore.getState().mode).toBe('assembled')
  })
})

describe('desplazamiento de piezas', () => {
  it('no mueve nada con el equipo armado y sin selección', () => {
    expect(liftDistance({ mode: 'assembled', selectedId: null }, 'gpu')).toBe(0)
  })

  it('usa el recorrido completo en vista explosionada', () => {
    expect(liftDistance({ mode: 'exploded', selectedId: null }, 'gpu')).toBe(PARTS.gpu.travel)
    expect(liftDistance({ mode: 'exploded', selectedId: null }, 'chassis')).toBe(0)
  })

  it('aparta el disipador al seleccionar el procesador', () => {
    const state = { mode: 'assembled', selectedId: 'cpu' } as const
    expect(liftDistance(state, 'cooler')).toBe(BLOCKER_LIFT)
    expect(liftDistance(state, 'cpu')).toBe(0)
    expect(liftDistance(state, 'gpu')).toBe(0)
  })

  it('nunca aparta una pieza más que su recorrido', () => {
    const state = { mode: 'assembled', selectedId: 'motherboard' } as const
    for (const blocker of PARTS.motherboard.blockedBy) {
      expect(liftDistance(state, blocker)).toBeLessThanOrEqual(PARTS[blocker].travel)
      expect(liftDistance(state, blocker)).toBeGreaterThan(0)
    }
  })
})

describe('piezas que tapan', () => {
  it('marca solo las que tapan a la seleccionada', () => {
    const state = { mode: 'assembled', selectedId: 'cpu' } as const
    expect(isBlocking(state, 'cooler')).toBe(true)
    expect(isBlocking(state, 'gpu')).toBe(false)
    expect(isBlocking(state, 'cpu')).toBe(false)
  })

  it('no marca ninguna en vista explosionada ni sin selección', () => {
    expect(isBlocking({ mode: 'exploded', selectedId: 'cpu' }, 'cooler')).toBe(false)
    expect(isBlocking({ mode: 'assembled', selectedId: null }, 'cooler')).toBe(false)
  })
})

describe('resaltado', () => {
  it('da prioridad a la selección sobre el señalado', () => {
    const state = { hoveredId: 'gpu', selectedId: 'gpu' } as const
    expect(highlightLevel(state, 'gpu')).toBe(2)
    expect(highlightLevel({ hoveredId: 'gpu', selectedId: null }, 'gpu')).toBe(1)
    expect(highlightLevel(state, 'cpu')).toBe(0)
  })
})
