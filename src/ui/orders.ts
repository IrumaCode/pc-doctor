import { create } from 'zustand'
import { createScenario, listScenarios } from '../engine'

// Órdenes disponibles y el diálogo para elegirlas. Separado del componente
// para que la recarga en caliente funcione y las pruebas no necesiten DOM.

interface OrdersDialog {
  open: boolean
  show: () => void
  hide: () => void
}

export const useOrdersDialog = create<OrdersDialog>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}))

export const ORDERS = listScenarios('desktop').map((id) => {
  const { scenario } = createScenario('desktop', id)
  return { id, mode: scenario.mode, symptom: scenario.symptom }
})

/** Número de orden de cada escenario, como en el talonario del taller. */
export function orderNumber(scenarioId: string): string {
  const index = Math.max(0, ORDERS.findIndex((s) => s.id === scenarioId))
  return String(42 + index).padStart(4, '0')
}

/** Si la orden de servicio final está a la vista. Se abre sola al terminar. */
export const useOrderView = create<OrdersDialog>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}))
