import type {
  BeepCode,
  BlockReason,
  CauseId,
  EvidenceId,
  Finding,
  PenaltyCode,
  Severity,
  ThermalStatus,
  ToolId,
  Verb,
} from '../engine'

/** Textos del servicio: herramientas, acciones, pasos, avisos y lecturas. */
export interface ServiceMessages {
  order: string
  orderNumber: string
  score: string
  time: string
  restart: string
  /** Lo que cuenta el cliente, por clave de escenario del motor. */
  symptoms: Record<string, string>
  tabs: { label: string; steps: string; parts: string }
  steps: {
    title: string
    done: string
    current: string
    /** Por id de paso de cualquier escenario. */
    list: Record<string, { title: string; hint: string }>
  }
  tools: {
    label: string
    hands: string
    names: Record<ToolId, string>
    holdBlades: string
  }
  machine: {
    name: string
    hint: string
    running: string
    off: string
    mains: string
    unplugged: string
    switchOn: string
    switchOff: string
    strapOn: string
  }
  actions: {
    title: string
    none: string
    readOnly: string
    verbs: Record<Verb, string>
    switchOn: string
    switchOff: string
    blowHolding: string
    connectTo: Record<'cpu-fan' | 'sys-fan', string>
    replaceFan: string
    inspectExternal: Record<'mains' | 'monitor', string>
  }
  screws: {
    title: string
    screw: (n: number) => string
    removed: string
    hint: string
  }
  severity: Record<Severity, string>
  penalties: Record<PenaltyCode, string>
  blocked: Record<BlockReason, string>
  blockedDetail: (names: string) => string
  findings: Record<Finding, string>
  readings: {
    title: string
    temps: string
    sensors: Record<string, string>
    status: Record<ThermalStatus, string>
    artifacts: string
    shutdown: string
    post: string
    noPower: string
    beep: Record<'1-short' | '5-short' | '3-long' | '1-long-2-short', string>
    fanError: string
    biosNote: string
    rails: string
    inTolerance: string
    outOfTolerance: string
    smart: string
    reallocated: string
    pending: string
    healthy: string
    failing: string
    inspection: string
  }
  notices: {
    label: string
    stepDone: (title: string) => string
    complete: string
    failed: string
    damaged: (name: string) => string
    dismiss: string
  }
  thermal: {
    title: string
    before: string
    after: string
    empty: string
    note: string
  }
  welcome: {
    tagline: string
    question: string
    machine: string
    desktop: string
    laptop: string
    laptopSoon: string
    mode: string
    preventive: string
    preventiveHint: string
    corrective: string
    correctiveHint: string
    start: string
    resume: string
    tour: string
    home: string
    help: string
  }
  tour: {
    label: string
    stops: Record<'scene' | 'tools' | 'card' | 'steps' | 'view', { title: string; body: string }>
    next: string
    back: string
    skip: string
    done: string
    progress: (current: number, total: number) => string
  }
  orders: {
    best: (score: number, time: string) => string
    open: string
    title: string
    intro: string
    preventive: string
    corrective: string
    start: string
    cancel: string
    warning: string
  }
  diagnosis: {
    title: string
    evidence: string
    noEvidence: string
    evidenceNames: Record<EvidenceId, string>
    inspected: (part: string) => string
    cause: string
    causes: Record<CauseId, string>
    submit: string
    done: (cause: string) => string
    hint: string
  }
  screen: {
    title: string
    off: string
    noSignal: string
    noImage: (beep: string) => string
    fanWarning: string
    artifacts: string
    desktop: string
    beeps: Record<BeepCode, string>
  }
  serviceOrder: {
    heading: string
    copy: string
    machine: string
    machineDesktop: string
    reason: string
    diagnosis: string
    work: string
    noWork: string
    notes: string
    noNotes: string
    time: string
    score: string
    temps: (sensor: string, before: string, after: string) => string
    delivered: string
    failed: string
    view: string
    close: string
    share: string
    copied: string
    print: string
    another: string
  }
  summary: {
    title: string
    diagnosis: string
    attempts: (n: number) => string
    failedTitle: string
    score: string
    time: string
    temps: string
    before: string
    after: string
    observations: string
    none: string
    work: string
  }
}
