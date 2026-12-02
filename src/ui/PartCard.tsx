import { useMessages } from '../i18n'
import { PARTS } from '../scene/catalog'
import { useViewStore } from '../state/viewStore'
import styles from './PartCard.module.css'

/** Ficha de la pieza seleccionada: qué es, cómo sale y qué la tapa. */
export function PartCard() {
  const m = useMessages()
  const selectedId = useViewStore((s) => s.selectedId)
  const select = useViewStore((s) => s.select)
  const hover = useViewStore((s) => s.hover)

  const part = selectedId ? m.parts[selectedId] : null
  const blockers = selectedId ? PARTS[selectedId].blockedBy : []

  return (
    <aside className={styles.panel} aria-labelledby="ficha-titulo">
      <p className="visually-hidden" role="status">
        {part ? `${m.card.selectedPrefix} ${part.name}` : ''}
      </p>

      {part && selectedId ? (
        <>
          <header className={styles.header}>
            <h2 id="ficha-titulo">{part.name}</h2>
            <button
              type="button"
              className={styles.close}
              aria-label={m.card.deselect}
              title={m.card.deselect}
              onClick={() => select(null)}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
              </svg>
            </button>
          </header>

          <div className={styles.body}>
            <section>
              <h3>{m.card.whatTitle}</h3>
              <p>{part.what}</p>
            </section>
            <section>
              <h3>{m.card.removalTitle}</h3>
              <p>{part.removal}</p>
            </section>
            {selectedId !== 'chassis' && (
              <section>
                <h3>{m.card.blockedTitle}</h3>
                {blockers.length === 0 ? (
                  <p>{m.card.blockedNone}</p>
                ) : (
                  <ul className={styles.blockers}>
                    {blockers.map((id) => (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => select(id)}
                          onPointerEnter={() => hover(id)}
                          onPointerLeave={() => hover(null)}
                          onFocus={() => hover(id)}
                          onBlur={() => hover(null)}
                        >
                          {m.parts[id].name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </>
      ) : (
        <>
          <header className={styles.header}>
            <h2 id="ficha-titulo">{m.card.emptyTitle}</h2>
          </header>
          <div className={styles.body}>
            <p>{m.card.emptyBody}</p>
            <section className={styles.controls}>
              <h3>{m.card.controlsTitle}</h3>
              <dl>
                {m.card.controls.map(({ action, how }) => (
                  <div key={action}>
                    <dt>{action}</dt>
                    <dd>{how}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}
    </aside>
  )
}
