import { beforeEach, describe, expect, it } from 'vitest'
import { canAct, highlightLevel, isBlocking, useViewStore } from './viewStore'

const initial = useViewStore.getState()

beforeEach(() => {
  useViewStore.setState(initial, true)
})

describe('estado de vista', () => {
  it('arranca armado, sin selección y con la medición final en termografía', () => {
    const s = useViewStore.getState()
    expect(s.mode).toBe('assembled')
    expect(s.thermalSet).toBe('after')
    expect(s.selectedId).toBeNull()
    expect(s.hoveredId).toBeNull()
  })

  it('alterna el diagrama explosionado, también desde termografía', () => {
    useViewStore.getState().toggleMode()
    expect(useViewStore.getState().mode).toBe('exploded')
    useViewStore.getState().toggleMode()
    expect(useViewStore.getState().mode).toBe('assembled')
    useViewStore.getState().setMode('thermal')
    useViewStore.getState().toggleMode()
    expect(useViewStore.getState().mode).toBe('exploded')
  })

  it('selecciona y suelta una pieza', () => {
    useViewStore.getState().select('gpu')
    expect(useViewStore.getState().selectedId).toBe('gpu')
    useViewStore.getState().select(null)
    expect(useViewStore.getState().selectedId).toBeNull()
  })

  it('elige qué medición pinta la termografía', () => {
    useViewStore.getState().setThermalSet('before')
    expect(useViewStore.getState().thermalSet).toBe('before')
  })

  it('solo deja actuar fuera del diagrama explosionado', () => {
    expect(canAct('assembled')).toBe(true)
    expect(canAct('thermal')).toBe(true)
    expect(canAct('exploded')).toBe(false)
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

describe('piezas que tapan', () => {
  it('marca solo las que tapan a la seleccionada', () => {
    const state = { mode: 'assembled', selectedId: 'cpu' } as const
    expect(isBlocking(state, 'cooler')).toBe(true)
    expect(isBlocking(state, 'gpu')).toBe(false)
    expect(isBlocking(state, 'cpu')).toBe(false)
  })

  it('también en termografía, pero no en el diagrama ni sin selección', () => {
    expect(isBlocking({ mode: 'thermal', selectedId: 'cpu' }, 'cooler')).toBe(true)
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
