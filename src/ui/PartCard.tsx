import { useMessages } from '../i18n'
import { PARTS, type PartId } from '../scene/catalog'
import { readingKey, useServiceStore } from '../state/serviceStore'
import { canAct, useViewStore } from '../state/viewStore'
import { ActionList, ScrewList } from './ActionList'
import { CustomerScreen } from './CustomerScreen'
import { DiagnosisPanel } from './DiagnosisPanel'
import { machineOffers, screwOffers, targetOffers } from './offers'
import styles from './PartCard.module.css'
import { ReadingView } from './Readings'
import { Summary } from './Summary'

/** Acciones con la herramienta en la mano, o el aviso de que el diagrama es solo para mirar. */
function Actions({ target }: { target: PartId | null }) {
  const m = useMessages()
  const mode = useViewStore((s) => s.mode)
  const sim = useServiceStore((s) => s.sim)
  const tool = useServiceStore((s) => s.tool)
  const holdBlades = useServiceStore((s) => s.holdBlades)

  if (!canAct(mode)) {
    return (
      <section>
        <h3>{m.service.actions.title}</h3>
        <p className={styles.note}>{m.service.actions.readOnly}</p>
      </section>
    )
  }

  const offers = target ? targetOffers(sim, target, tool, holdBlades) : machineOffers(sim, tool)
  const screws = target ? screwOffers(sim, target, tool) : []
  const hasScrews = target !== null && Object.values(sim.machine.screws).some((s) => s.holds === target)

  return (
    <>
      <section>
        <h3>{m.service.actions.title}</h3>
        <ActionList offers={offers} />
      </section>
      {hasScrews && (
        <section>
          <h3>{m.service.screws.title}</h3>
          {screws.length > 0 ? <ScrewList offers={screws} /> : <p className={styles.note}>{m.service.screws.hint}</p>}
        </section>
      )}
    </>
  )
}

function MachineSheet() {
  const m = useMessages()
  const power = useServiceStore((s) => s.sim.machine.power)
  const strap = useServiceStore((s) => s.sim.session.esdStrapOn)
  const post = useServiceStore((s) => s.readings.post)
  const temps = useServiceStore((s) => s.readings.temps)
  const mains = useServiceStore((s) => s.readings['inspection:mains'])
  const monitor = useServiceStore((s) => s.readings['inspection:monitor'])
  const corrective = useServiceStore((s) => s.sim.scenario.mode === 'corrective')
  const t = m.service.machine

  const status = [
    power.running ? t.running : t.off,
    power.mainsConnected ? t.mains : t.unplugged,
    ...(power.psuSwitchOn === null ? [] : [power.psuSwitchOn ? t.switchOn : t.switchOff]),
    ...(strap ? [t.strapOn] : []),
  ]

  return (
    <>
      <header className={styles.header}>
        <h2 id="ficha-titulo">{t.name}</h2>
      </header>
      <div className={styles.body}>
        <ul className={styles.status} aria-label={t.name}>
          {status.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <CustomerScreen />
        <p className={styles.note}>{t.hint}</p>
        <Actions target={null} />
        {post && <ReadingView reading={post} />}
        {temps && <ReadingView reading={temps} />}
        {mains && <ReadingView reading={mains} />}
        {monitor && <ReadingView reading={monitor} />}
        {corrective && <DiagnosisPanel />}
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
  )
}

function PartSheet({ id }: { id: PartId }) {
  const m = useMessages()
  const select = useViewStore((s) => s.select)
  const hover = useViewStore((s) => s.hover)
  const readings = useServiceStore((s) => s.readings)
  const part = m.parts[id]
  const blockers = PARTS[id].blockedBy
  const own = Object.values(readings).filter((r) =>
    r.kind === 'rails' ? id === 'psu' : 'target' in r && r.target === id,
  )

  return (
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
        <Actions target={id} />
        {own.map((reading) => (
          <ReadingView key={readingKey(reading)} reading={reading} />
        ))}
        <section>
          <h3>{m.card.whatTitle}</h3>
          <p>{part.what}</p>
        </section>
        <section>
          <h3>{m.card.removalTitle}</h3>
          <p>{part.removal}</p>
        </section>
        {id !== 'chassis' && (
          <section>
            <h3>{m.card.blockedTitle}</h3>
            {blockers.length === 0 ? (
              <p>{m.card.blockedNone}</p>
            ) : (
              <ul className={styles.blockers}>
                {blockers.map((b) => (
                  <li key={b}>
                    <button
                      type="button"
                      onClick={() => select(b)}
                      onPointerEnter={() => hover(b)}
                      onPointerLeave={() => hover(null)}
                      onFocus={() => hover(b)}
                      onBlur={() => hover(null)}
                    >
                      {m.parts[b].name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  )
}

/** Ficha de la derecha: el equipo, la pieza elegida o el resumen final. */
export function PartCard() {
  const m = useMessages()
  const selectedId = useViewStore((s) => s.selectedId)
  const status = useServiceStore((s) => s.sim.session.status)

  return (
    <aside className={styles.panel} aria-labelledby="ficha-titulo" data-tour="card">
      <p className="visually-hidden" role="status">
        {selectedId ? `${m.card.selectedPrefix} ${m.parts[selectedId].name}` : ''}
      </p>
      {status !== 'active' ? (
        <Summary />
      ) : selectedId ? (
        <PartSheet key={selectedId} id={selectedId} />
      ) : (
        <MachineSheet />
      )}
    </aside>
  )
}
