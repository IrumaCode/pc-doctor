import { create } from 'zustand'
import { recordCompletion, type OrderRecord } from './persistence'

/** Récords por orden y si ya se vio la bienvenida. */
interface ProgressState {
  welcomed: boolean
  records: Record<string, OrderRecord>
  markWelcomed: () => void
  addCompletion: (scenarioId: string, score: number, timeMs: number) => void
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  welcomed: false,
  records: {},
  markWelcomed: () => set({ welcomed: true }),
  addCompletion: (scenarioId, score, timeMs) =>
    set({ records: recordCompletion(get().records, scenarioId, score, timeMs) }),
}))
