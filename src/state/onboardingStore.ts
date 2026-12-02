import { create } from 'zustand'

/** Marcas del recorrido guiado, en orden. Cada una apunta a un `data-tour`. */
export const TOUR = ['scene', 'tools', 'card', 'steps', 'view'] as const
export type TourStop = (typeof TOUR)[number]

interface OnboardingState {
  welcomeOpen: boolean
  /** Índice de la marca visible del recorrido, o `null` si no hay recorrido. */
  tour: number | null
  openWelcome: () => void
  closeWelcome: () => void
  startTour: () => void
  next: () => void
  back: () => void
  endTour: () => void
}

export const useOnboarding = create<OnboardingState>((set, get) => ({
  welcomeOpen: false,
  tour: null,
  openWelcome: () => set({ welcomeOpen: true, tour: null }),
  closeWelcome: () => set({ welcomeOpen: false }),
  startTour: () => set({ welcomeOpen: false, tour: 0 }),
  next: () => {
    const { tour } = get()
    if (tour === null) return
    set({ tour: tour + 1 < TOUR.length ? tour + 1 : null })
  },
  back: () => {
    const { tour } = get()
    if (tour !== null && tour > 0) set({ tour: tour - 1 })
  },
  endTour: () => set({ tour: null }),
}))
