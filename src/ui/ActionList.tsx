import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import styles from './ActionList.module.css'
import { offerLabel } from './labels'
import type { Offer, ScrewOffer } from './offers'

/** Acciones propuestas para la herramienta en la mano. El motor decide si valen. */
export function ActionList({ offers }: { offers: readonly Offer[] }) {
  const m = useMessages()
  const dispatch = useServiceStore((s) => s.dispatch)
  if (offers.length === 0) return <p className={styles.empty}>{m.service.actions.none}</p>
  return (
    <ul className={styles.actions}>
      {offers.map((offer) => (
        <li key={offer.key}>
          <button type="button" className={styles.action} onClick={() => dispatch(offer.action)}>
            {offerLabel(m, offer)}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Tornillos de la pieza: cada uno con su acción, en el orden que la persona elija. */
export function ScrewList({ offers }: { offers: readonly ScrewOffer[] }) {
  const m = useMessages()
  const dispatch = useServiceStore((s) => s.dispatch)
  return (
    <ul className={styles.screws}>
      {offers.map((offer) => (
        <li key={offer.key}>
          <button
            type="button"
            className={styles.screw}
            data-removed={offer.removed || undefined}
            onClick={() => dispatch(offer.action)}
          >
            <span>{m.service.screws.screw(offer.index)}</span>
            <span className={styles.verb}>
              {offer.removed ? m.service.actions.verbs.screw : m.service.actions.verbs.unscrew}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
