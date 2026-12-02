import { matchingStep } from '../scenarios/progress'
import {
  closedPanels,
  energized,
  holderAccess,
  pendingBlockers,
  screwsIn,
  screwsOf,
  type Target,
} from '../model/queries'
import { hasFlag } from '../model/session'
import type { ComponentState, ToolId, Verb } from '../model/types'
import { isHandsOn, isInsideWork } from './scope'
import {
  PASS,
  block,
  penalize,
  type PenaltyDraft,
  type Rule,
  type RuleContext,
  type RuleOutcome,
} from './types'

export const ONCE_ENERGIZED = 'once:energized'
export const ONCE_RESIDUAL = 'once:residual'

/** Herramientas metálicas: nunca contra una batería hinchada. */
const METAL: ReadonlySet<ToolId> = new Set<ToolId>(['screwdriver', 'multimeter'])

/** Lo que no se hace nunca, con o sin herramienta. */
export const forbiddenRule: Rule = {
  id: 'forbidden',
  check({ action, target }) {
    if (target?.kind !== 'component') return PASS
    const { component } = target
    if (action.verb === 'open' && component.kind === 'psu') return block('psu-never-open')
    if (component.swollen && action.tool && METAL.has(action.tool)) {
      return {
        type: 'fail',
        penalty: { code: 'battery-punctured', severity: 'fatal', target: component.id },
      }
    }
    return PASS
  },
}

type TargetKind = Target['kind']

const MACHINE_VERBS: readonly Verb[] = [
  'shutdown',
  'power-on',
  'psu-switch',
  'unplug',
  'plug-in',
  'drain',
  'attach-strap',
  'remove-strap',
  'record-baseline',
  'load-test',
  'diagnose',
  'tidy-cables',
]

function allowedTargets(verb: Verb): readonly TargetKind[] {
  if (MACHINE_VERBS.includes(verb)) return ['machine']
  if (verb === 'unscrew' || verb === 'screw') return ['screw']
  if (verb === 'open' || verb === 'close') return ['panel']
  if (verb === 'inspect') return ['component', 'external']
  return ['component']
}

/** Cada verbo actúa sobre un tipo de objetivo. */
export const targetRule: Rule = {
  id: 'target',
  check({ action, target }) {
    if (!target || !allowedTargets(action.verb).includes(target.kind)) {
      return block('invalid-target', [action.target])
    }
    return PASS
  },
}

const TOOLS: Partial<Record<Verb, readonly (ToolId | null)[]>> = {
  'record-baseline': ['software'],
  'load-test': ['software'],
  'read-smart': ['software'],
  backup: ['software'],
  'attach-strap': ['esd-strap'],
  blow: ['compressed-air'],
  brush: ['brush'],
  'clean-paste': ['isopropyl'],
  'apply-paste': ['thermal-paste'],
  measure: ['multimeter', 'psu-tester'],
  'tidy-cables': ['cable-ties'],
  reroute: [null, 'cable-ties'],
  connect: [null, 'plastic-pick'],
  disconnect: [null, 'plastic-pick'],
}

function allowedTools({ action, target }: RuleContext): readonly (ToolId | null)[] {
  if (target?.kind === 'screw') return target.screw.thumb ? [null, 'screwdriver'] : ['screwdriver']
  return TOOLS[action.verb] ?? [null]
}

/** La herramienta en la mano sirve para lo que se intenta. */
export const toolRule: Rule = {
  id: 'tool',
  check(ctx) {
    const allowed = allowedTools(ctx)
    if (allowed.includes(ctx.action.tool)) return PASS
    return block(
      'wrong-tool',
      allowed.map((tool) => tool ?? 'hands'),
    )
  },
}

/** Verbos que solo se hacen desde el software, sin tocar el equipo. */
const REMOTE: ReadonlySet<Verb> = new Set<Verb>(['read-smart', 'backup'])
const OUTSIDE: ReadonlySet<Verb> = new Set<Verb>(['blow', 'brush', 'inspect'])

function componentAccess({ action, state }: RuleContext, c: ComponentState): RuleOutcome {
  const { machine } = state
  const { verb } = action
  if (REMOTE.has(verb)) return PASS
  const fromOutside = OUTSIDE.has(verb) && c.exterior
  const closed = fromOutside ? [] : closedPanels(machine, c.access)
  if (closed.length > 0) return block('panel-closed', closed)
  if ((verb === 'remove' || verb === 'replace') && c.soldered) return block('soldered')
  if (verb === 'remove' || verb === 'reseat' || verb === 'clean-paste' || verb === 'apply-paste') {
    const blockers = pendingBlockers(machine, c)
    if (blockers.length > 0) return block('blocked-by', blockers)
  }
  if (verb === 'remove' || verb === 'reseat') {
    const screws = screwsIn(machine, c.id)
    if (screws.length > 0) return block('screws-in', screws)
  }
  if (verb === 'remove' && c.connector && c.connected) return block('disconnect-first')
  return PASS
}

/** Acceso físico: paneles, piezas que tapan, tornillos y conectores. */
export const accessRule: Rule = {
  id: 'access',
  check(ctx) {
    const { target, action, state } = ctx
    switch (target?.kind) {
      case 'panel': {
        const screws = action.verb === 'open' ? screwsIn(state.machine, target.id) : []
        return screws.length > 0 ? block('screws-in', screws) : PASS
      }
      case 'screw': {
        if (!target.screw.interior) return PASS
        const closed = closedPanels(state.machine, holderAccess(state.machine, target.screw.holds))
        return closed.length > 0 ? block('panel-closed', closed) : PASS
      }
      case 'component':
        return componentAccess(ctx, target.component)
      default:
        return PASS
    }
  },
}

/** Trabajar dentro con energía conectada, o sin descargar los condensadores. */
export const powerRule: Rule = {
  id: 'power',
  check(ctx) {
    if (!isInsideWork(ctx)) return PASS
    const { target, action, state } = ctx
    // Soltar la batería es justamente la forma de quitar la energía.
    if (
      action.verb === 'disconnect' &&
      target?.kind === 'component' &&
      target.component.kind === 'battery'
    ) {
      return PASS
    }
    const { machine, session } = state
    if (energized(machine)) {
      return hasFlag(session, ONCE_ENERGIZED)
        ? PASS
        : penalize({ code: 'energized', severity: 'major', target: action.target, once: ONCE_ENERGIZED })
    }
    if (machine.power.residualCharge && !hasFlag(session, ONCE_RESIDUAL)) {
      return penalize({
        code: 'residual-charge',
        severity: 'minor',
        target: action.target,
        once: ONCE_RESIDUAL,
      })
    }
    return PASS
  },
}

/** Cada tercera descarga sin pulsera daña la pieza tocada. */
export const ESD_DAMAGE_EVERY = 3
export const ESD_DAMAGE = 0.5

/** Tocar piezas sin la pulsera antiestática. */
export const esdRule: Rule = {
  id: 'esd',
  check(ctx) {
    const { session } = ctx.state
    if (session.esdStrapOn || !isHandsOn(ctx)) return PASS
    const strikes = session.penalties.filter((p) => p.code === 'no-esd-strap').length + 1
    const damage =
      strikes % ESD_DAMAGE_EVERY === 0 && ctx.target?.kind === 'component'
        ? { id: ctx.target.component.id, amount: ESD_DAMAGE }
        : undefined
    return penalize({ code: 'no-esd-strap', severity: 'minor', target: ctx.action.target, damage })
  },
}

/** Apriete en cruz y tornillos que no corresponden a su alojamiento. */
export const fasteningRule: Rule = {
  id: 'fastening',
  check({ target, action, state }) {
    if (target?.kind !== 'screw') return PASS
    const { machine, session } = state
    const { screw, id } = target
    const tightening = action.verb === 'screw'
    const penalties: PenaltyDraft[] = []

    if (screw.cross !== null) {
      // Al aflojar, el turno es del más bajo que sigue puesto; al apretar, del más bajo suelto.
      const turns = screwsOf(machine, screw.holds)
        .filter(([, s]) => s.cross !== null && s.removed === tightening)
        .map(([, s]) => s.cross ?? 0)
      const once = `once:cross:${action.verb}:${screw.holds}`
      if (screw.cross !== Math.min(...turns) && !hasFlag(session, once)) {
        penalties.push({ code: 'not-cross-pattern', severity: 'minor', target: screw.holds, once })
      }
    }

    if (tightening) {
      const loose = session.mat.find((s) => s.origin === (action.options?.from ?? id))
      if (loose && loose.lengthMm > screw.lengthMm) {
        penalties.push({
          code: 'long-screw',
          severity: 'major',
          target: id,
          damage: { id: screw.damages ?? screw.holds, amount: 0.5 },
        })
      }
    }
    return penalize(...penalties)
  },
}

/** En el preventivo, los pasos van en orden. */
export const orderRule: Rule = {
  id: 'order',
  check({ state, action }) {
    const { scenario, session } = state
    if (!scenario.enforceOrder) return PASS
    const index = matchingStep(state, action)
    const step = scenario.steps[index]
    if (!step) return PASS
    const skipped = scenario.steps
      .slice(0, index)
      .some((s) => !session.stepsDone.includes(s.id))
    const once = `once:order:${step.id}`
    if (!skipped || hasFlag(session, once)) return PASS
    return penalize({ code: 'out-of-order', severity: 'minor', target: step.id, once })
  },
}

/** Reemplazar sin diagnóstico, o una pieza que estaba sana, cuesta al cliente. */
export const diagnosisRule: Rule = {
  id: 'diagnosis',
  check({ state, action }) {
    if (action.verb !== 'replace') return PASS
    const { scenario, session } = state
    if (scenario.mode === 'corrective' && session.diagnosis === null) {
      return penalize({ code: 'no-diagnosis', severity: 'cost', target: action.target })
    }
    if (!scenario.faulty.includes(action.target)) {
      return penalize({ code: 'unneeded-replacement', severity: 'cost', target: action.target })
    }
    return PASS
  },
}

/** Orden de la cadena: primero lo que nunca se hace, al final el costo al cliente. */
export const RULES: readonly Rule[] = [
  forbiddenRule,
  targetRule,
  toolRule,
  accessRule,
  powerRule,
  esdRule,
  fasteningRule,
  orderRule,
  diagnosisRule,
]
