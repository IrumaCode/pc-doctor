import { create } from 'zustand'
import { en } from './en'
import { es } from './es'
import type { Messages } from './messages'

export type Locale = 'es' | 'en'

export const LOCALES: readonly Locale[] = ['es', 'en']

const catalog: Record<Locale, Messages> = { es, en }

interface LocaleState {
  locale: Locale
  setLocale: (locale: Locale) => void
}

// El idioma vive en un store y no en un contexto de React porque las etiquetas
// de la escena se pintan en una raíz de React aparte, donde el contexto no llega.
export const useLocaleStore = create<LocaleState>((set) => ({
  locale: 'es',
  setLocale: (locale) => set({ locale }),
}))

export function useMessages(): Messages {
  return catalog[useLocaleStore((s) => s.locale)]
}

export type { Messages, PartMessages } from './messages'
export type { ServiceMessages } from './serviceMessages'

export function useLocale(): Locale {
  return useLocaleStore((s) => s.locale)
}
