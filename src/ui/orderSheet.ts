import { CAUSES, type CauseId, type ServiceReport } from '../engine'
import type { Messages } from '../i18n'
import { formatTime, targetName } from './labels'

// Contenido de la orden de servicio final, como datos y como texto plano para
// compartir. Separado del componente para probarlo sin navegador.

export interface OrderLine {
  label: string
  value: string
}

export interface OrderSheet {
  number: string
  delivered: boolean
  fields: OrderLine[]
  work: string[]
  notes: { text: string; points: number }[]
  temps: string[]
  time: string
  score: string
}

const isCause = (c: string | null): c is CauseId => c !== null && (CAUSES as readonly string[]).includes(c)

/** Una línea por acción, con sus piezas: así la orden cabe en un papel. */
function groupWork(m: Messages, work: ServiceReport['work']): string[] {
  const groups = new Map<string, string[]>()
  for (const { verb, target } of work) {
    const label = m.service.actions.verbs[verb]
    const name = targetName(m, target)
    groups.set(label, [...(groups.get(label) ?? []), name])
  }
  return [...groups].map(([label, names]) => `${label}: ${names.join(', ')}`)
}

export function orderSheet(m: Messages, report: ServiceReport, number: string): OrderSheet {
  const o = m.service.serviceOrder
  const fields: OrderLine[] = [
    { label: o.machine, value: o.machineDesktop },
    { label: o.reason, value: m.service.symptoms[report.symptom] ?? report.symptom },
  ]
  if (report.mode === 'corrective') {
    const cause = isCause(report.diagnosis) ? m.service.diagnosis.causes[report.diagnosis] : '—'
    fields.push({ label: o.diagnosis, value: `${cause} (${m.service.summary.attempts(report.diagnosisAttempts)})` })
  }
  const sensors = Object.keys(report.temps.after ?? report.temps.before ?? {})
  const degrees = (value: number | undefined) => (value === undefined ? '—' : `${value.toFixed(0)} °C`)

  return {
    number,
    delivered: report.status === 'complete',
    fields,
    work: groupWork(m, report.work),
    notes: report.observations.map((p) => ({ text: m.service.penalties[p.code], points: p.points })),
    temps: sensors.map((id) =>
      o.temps(m.service.readings.sensors[id] ?? id, degrees(report.temps.before?.[id]), degrees(report.temps.after?.[id])),
    ),
    time: formatTime(report.elapsedMs),
    score: `${report.score} / 100`,
  }
}

/** La orden en texto plano, para compartir o copiar. */
export function orderText(m: Messages, sheet: OrderSheet): string {
  const o = m.service.serviceOrder
  const lines = [
    `${m.app.name} · ${o.heading} ${sheet.number}`,
    ...sheet.fields.map((f) => `${f.label}: ${f.value}`),
    '',
    `${o.work}:`,
    ...(sheet.work.length ? sheet.work.map((w) => `- ${w}`) : [o.noWork]),
    '',
    `${o.notes}:`,
    ...(sheet.notes.length ? sheet.notes.map((n) => `- ${n.text} (−${n.points})`) : [o.noNotes]),
    '',
    ...sheet.temps,
    `${o.time}: ${sheet.time} · ${o.score}: ${sheet.score}`,
    sheet.delivered ? o.delivered : o.failed,
  ]
  return lines.join('\n')
}
