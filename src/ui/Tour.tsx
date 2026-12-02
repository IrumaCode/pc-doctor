import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { TOUR, useOnboarding } from '../state/onboardingStore'
import styles from './Tour.module.css'

interface Box {
  top: number
  left: number
  width: number
  height: number
}

const GAP = 12
const CARD_WIDTH = 300

function measure(stop: string): Box | null {
  const element = document.querySelector(`[data-tour="${stop}"]`)
  if (!element) return null
  const r = element.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

/** Dónde va la tarjeta: debajo de la zona si cabe, si no encima, y siempre dentro de la ventana. */
function place(box: Box, cardHeight: number): { top: number; left: number } {
  const below = box.top + box.height + GAP
  const fitsBelow = below + cardHeight < window.innerHeight - GAP
  const top = fitsBelow ? below : Math.max(GAP, box.top - cardHeight - GAP)
  const left = Math.min(Math.max(GAP, box.left + box.width / 2 - CARD_WIDTH / 2), window.innerWidth - CARD_WIDTH - GAP)
  // Zonas muy altas (la escena, la ficha): la tarjeta va dentro, arriba.
  if (!fitsBelow && box.top - cardHeight - GAP < 0) return { top: box.top + GAP, left }
  return { top, left }
}

/** Recorrido guiado de 30 segundos por las cinco zonas de la vista de trabajo. */
export function Tour() {
  const m = useMessages()
  const t = m.service.tour
  const index = useOnboarding((s) => s.tour)
  const next = useOnboarding((s) => s.next)
  const back = useOnboarding((s) => s.back)
  const end = useOnboarding((s) => s.endTour)
  const [box, setBox] = useState<Box | null>(null)
  const [cardHeight, setCardHeight] = useState(180)
  const card = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const stop = index === null ? null : TOUR[index]

  useLayoutEffect(() => {
    if (!stop) return
    const update = () => setBox(measure(stop))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [stop])

  useLayoutEffect(() => {
    if (card.current) setCardHeight(card.current.offsetHeight)
  }, [stop, box])

  useEffect(() => {
    if (!stop) return
    title.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') end()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stop, end])

  if (index === null || !stop || !box) return null
  const text = t.stops[stop]
  const last = index === TOUR.length - 1
  const position = place(box, cardHeight)

  return (
    <div className={styles.layer}>
      <div
        className={styles.ring}
        style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8 }}
        aria-hidden="true"
      />
      <div
        ref={card}
        className={styles.card}
        role="dialog"
        aria-labelledby="recorrido-titulo"
        aria-describedby="recorrido-texto"
        style={{ top: position.top, left: position.left, width: CARD_WIDTH }}
      >
        <p className={styles.progress}>
          {t.label} · {t.progress(index + 1, TOUR.length)}
        </p>
        <h2 id="recorrido-titulo" ref={title} tabIndex={-1} className={styles.title}>
          {text.title}
        </h2>
        <p id="recorrido-texto">{text.body}</p>
        <div className={styles.buttons}>
          <button type="button" className={styles.skip} onClick={end}>
            {t.skip}
          </button>
          {index > 0 && (
            <button type="button" className={styles.secondary} onClick={back}>
              {t.back}
            </button>
          )}
          <button type="button" className={styles.primary} onClick={next}>
            {last ? t.done : t.next}
          </button>
        </div>
      </div>
    </div>
  )
}
