import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register } from 'claude-code'

import type { Agent, Mood, Report, Role, Scene } from '../types'
import { EMPTY, agentOf, planAfter, reportOf, stepOf } from './agents'
import { COLOR, NAME, ROLES, SLOT, avatar, chip, terminal } from './sprites'
import type { Pose } from './sprites'

const WORK: Record<Role, string> = {
  planificateur: 'CALCUL DE TOPOLOGIE ET MODÉLISATION DU GRAPHE...',
  codeur: 'ALLOCATION DES THREADS. EXÉCUTION BRUTE EN COURS...',
  testeur: "SCAN D'INTÉGRITÉ ET BENCHMARK EN COURS...",
  relecteur: 'ISOLATION DU POINTEUR ET RÉÉCRITURE SYNTAXIQUE...',
}
const DONE: Record<Role, string> = {
  planificateur: 'TRAJECTOIRE VERROUILLÉE. PRÊT POUR EXÉCUTION.',
  codeur: 'PROCESSUS TERMINÉS. LATENCE NULLE.',
  testeur: 'INTÉGRITÉ CERTIFIÉE. ZÉRO ANOMALIE.',
  relecteur: 'PATCH INJECTÉ. REGISTRES PROPRES.',
}
const FAILED = 'ALERTE CRITIQUE : ÉCHEC DE VALIDATION CONSIGNÉ.'
// A clicked unit gives its own diagnostic: its signature, then what it counted this session.
const CHECK: Record<Role, { sign: string; count: string }> = {
  planificateur: { sign: 'NOYAU STABLE', count: 'LECTURES' },
  codeur: { sign: 'MOTEUR ARMÉ', count: 'EXÉCUTIONS' },
  testeur: { sign: 'SENTINELLE ACTIVE', count: 'CONTRÔLES' },
  relecteur: { sign: 'ACCÈS BAS NIVEAU OUVERT', count: 'RÉVISIONS' },
}
const JOBS = 8   // relays remembered at once, each with the unit that holds its baton
const DIAGNOSTIC = 3000   // how long a clicked unit holds the terminal, in milliseconds
// A relay of /iron-core-relais is said from one unit to the next: what the first hands over, what the second takes on.
const GIVES: Record<Role, string> = {
  planificateur: 'PLAN TRANSMIS',
  codeur: 'PATCH TRANSMIS',
  testeur: 'RAPPORT TRANSMIS',
  relecteur: 'VERDICT TRANSMIS',
}
const TAKES: Record<Role, string> = {
  planificateur: 'À TOI LE CALCUL',
  codeur: "À TOI L'EXÉCUTION",
  testeur: 'À TOI LE CONTRÔLE',
  relecteur: "À TOI L'AUDIT",
}
const REST: Scene = { role: null, mood: 'dort', line: 'QUATRE UNITÉS EN LIGNE.', from: null, isNod: false }

const scene = atom({ plugin: 'iron-core', key: 'scene' } as const, REST, { shape: 'scene-2' })
const isHidden = atom({ plugin: 'iron-core', key: 'isHidden' } as const, false)

const agents = atom({ plugin: 'iron-core', key: 'agents' } as const, [], { shape: 'agents-1' })
const dismissed = atom({ plugin: 'iron-core', key: 'dismissed' } as const, [], { shape: 'dismissed-1' })
const opened = atom({ plugin: 'iron-core', key: 'opened' } as const, '')
const POST = 'poste'
const TITLE = 'Poste de commande'
const WAITS: Record<string, string> = {
  'permission prompt': 'AUTORISATION REQUISE',
  'input needed': 'RÉPONSE REQUISE',
  'dialog open': 'FENÊTRE À FERMER',
}

const TESTS = /\b(test|tests|vitest|jest|pytest|playwright|lint|tsc|validate)\b|--check\b/
/** Checks whose name is also a file name or a plain word: they count only as the command itself, alone or behind a runner. */
const CHECKERS = /(?:^|[;&|(\n])\s*(?:(?:do|then|time|exec|env|timeout\s+\S+|\w+=\S*)\s+)*(?:\S*\/)?(?:(?:pnpm|npm|npx|yarn|bun|bunx|uv|uvx|poetry|cargo|make|just|turbo|nx|deno|python3?\s+-m)\b(?![^;&|\n]*\s(?:add|install|i|remove|uninstall)\s)[^;&|\n]*?\s(?:[\w@/-]+:)?)?(?:typecheck|e2e|clippy|mypy|ruff\s+check)(?![\w/.-])/
/** Linters, matched like CHECKERS but behind a launcher only: `npm ls eslint` or `pnpm up eslint` runs no check. */
const LINTERS = /(?:^|[;&|(\n])\s*(?:(?:do|then|time|exec|env|timeout\s+\S+|\w+=\S*)\s+)*(?:\S*\/)?(?:(?:pnpm|npm|npx|yarn|bun|bunx|make|just|turbo|nx)\s+(?:(?:exec|dlx|x|run|workspace\s+\S+|-[^\s;&|]*(?:\s+(?!(?:add|install|i|remove|rm|uninstall|up|update|upgrade|why|ls|list|info|view)(?!\S))[^-\s;&|][^\s;&|]*)?)\s+)*(?:\S*\/)?)?(?:eslint|go\s+vet|biome\s+check)(?![\w/.-])/
const REVIEW = /\bgit\b.*\b(diff|show|log|status|blame)\b|\bgh pr\b/
const LOOK = /^\s*(cat(?!\s*(?:>|<<))|ls|head|tail|grep|rg|find|sed -n|wc|jq|tree|cd|git ls-files|git grep)\b/

/** Which companion a tool call belongs to; null leaves the stage as it is. */
export function roleOf(tool: string, command: string): Role | null {
  if (/^(Write|Agent|Workflow)$/.test(tool)) return 'codeur'
  if (/^(Edit|NotebookEdit)$/.test(tool)) return 'relecteur'
  if (/^(Read|Grep|Glob|EnterPlanMode)$/.test(tool)) return 'planificateur'
  if (/^(WebSearch|WebFetch)$/.test(tool)) return 'testeur'
  if (/^mcp__(Claude_Browser|claude-in-chrome|Claude_Code_iOS_Simulator)__/.test(tool)) return 'testeur'
  if (tool === 'ReportFindings') return 'relecteur'
  if (tool !== 'Bash') return null
  // Where it runs, what a heredoc holds and what a commit says are not the command: none of them decides the unit.
  const act = command
    .replace(/(\b(?:cat|tee|git|node|python3?)\b[^\n]*<<-?\s*(["']?)(\w+)\2[^\n]*)\n(?:[^]*?\n)?[ \t]*\3(?!\w)/g, '$1')
    .replace(/^(?:\s*cd\s+(?:"[^"]*"|'[^']*'|\\[^]|[^\s;&|"'\\])+\s*(?:&&|;|\n)\s*)+(?=\S)/, '')
    .replace(/\bgit(?:\s+-C\s+(?:"[^"]*"|'[^']*'|\\[^]|[^\s;&|"'\\])+)+/g, 'git')
    .replace(/\bgit(?:\s+-c\s+\S+)*\s+commit(?![\w-])(?:"(?:\\[^]|[^"\\])*"|'[^']*'|[^;&|\n"'])*/g, 'git commit')
  const bare = act.replace(/"(?:\\[^]|[^"\\])*"|'[^']*'/g, '""')
  if (TESTS.test(act) || CHECKERS.test(bare) || LINTERS.test(bare)) return 'testeur'
  if (REVIEW.test(act)) return 'relecteur'
  return LOOK.test(act) ? 'planificateur' : 'codeur'
}

/** The role of a session /iron-core-relais starts, read from its title: « 2/4 Codeur : … ». */
export function roleOfTitle(title: string): Role | null {
  const word = /^[1-4]\/4\s+(\S+)/.exec(title)?.[1]?.toLowerCase()
  return ROLES.find(role => role === word) ?? null
}

/** What that session works on, the part of its title after the colon: units on one job pass the baton. */
export function jobOfTitle(title: string): string {
  return title.slice(title.indexOf(':') + 1).trim().toLowerCase()
}

/** The role this very session plays, when its brief names exactly one role file. */
export function roleOfBrief(text: string): Role | null {
  const named = ROLES.filter(role => text.includes(`roles/${role}.md`))
  return named.length === 1 ? (named[0] ?? null) : null
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

// What one session's stage remembers between two events. Never in the state: nothing draws from it.
type Stage = {
  shown: string                         // skips a write, and so a redraw, when nothing changed
  held: Scene | null                    // what the terminal goes back to after a diagnostic
  hold: { cancel: () => void } | null   // set while a clicked unit holds the terminal
  tally: Record<Role, number>           // what each unit did this session, for its diagnostic
  alerts: number
}

const say = (role: Role | null, mood: Mood, line: string, from: Role | null = null): Scene => ({ role, mood, line, from, isNod: false })
/** Who speaks, as the terminal titles it and as a screen reader hears it. */
const voice = (now: Scene): string => {
  if (now.role === null) return ''
  return now.from ? `${NAME[now.from]} ▸ ${NAME[now.role]} : ` : `${NAME[now.role]} : `
}

// The companions are decoration: whatever goes wrong here must never reach the session.
async function play($: Engine, stage: Stage, next: Scene) {
  if (stage.hold !== null && !next.isNod) {
    stage.held = next   // the diagnostic keeps its three seconds: this one comes after it
    return
  }
  const key = `${next.role}|${next.mood}|${next.line}|${next.from}|${next.isNod}`
  if (key === stage.shown) return
  stage.shown = key
  try {
    await update($, scene, () => next)
  } catch {
    stage.shown = ''
  }
}

// A click: the unit nods and holds the terminal with its own diagnostic, then hands it back.
async function diagnose($: Engine, stage: Stage, role: Role) {
  try {
    if (stage.hold === null) {
      const before = await read($, scene)
      stage.held = before.isNod ? REST : before
    }
    stage.hold?.cancel()
    stage.hold = $.clock.after(DIAGNOSTIC, () => {
      stage.hold = null
      const back = stage.held ?? REST
      stage.held = null
      void play($, stage, back)
    })
    const { sign, count } = CHECK[role]
    const alerts = role === 'testeur' ? ` ALERTES : ${stage.alerts}.` : ''
    await play($, stage, { role, mood: 'content', line: `${sign}. ${count} : ${stage.tally[role]}.${alerts}`, from: null, isNod: true })
  } catch {}
}

let report: Report = EMPTY
let isReportDue = false
let watch: { cancel: () => void } | null = null
let seen = ''

async function home($: Engine): Promise<string> {
  return (await $.env.get('CLAUDE_CONFIG_DIR')) ?? `${await $.env.get('HOME')}/.claude`
}

// At most one small write a second and a half, after the action: no call ever waits for it.
function tell($: Engine) {
  if (isReportDue) return
  isReportDue = true
  $.clock.after(1500, async () => {
    isReportDue = false
    try {
      const running = (await $.agent.list()).filter(one => one.status === 'running')
      const helpers = running.slice(0, 8).map(one => one.description)
      await $.fs.write(`${await home($)}/iron-core/${await $.session.id()}.json`, JSON.stringify({ ...report, helpers }))
    } catch {}
  })
}

// Reads the live sessions; writes, and so redraws, only when something changed.
async function look($: Engine) {
  try {
    const root = await home($)
    const files = (await $.fs.list(`${root}/sessions`)).filter(file => /^\d+\.json$/.test(file.name)).slice(0, 40)
    const found = await Promise.all(files.map(async file => {
      const live = agentOf(await $.fs.read(`${root}/sessions/${file.name}`).catch(() => ''))
      if (live === null) return null
      return { ...live, report: reportOf(await $.fs.read(`${root}/iron-core/${live.id}.json`).catch(() => '')) }
    }))
    const rank = { waiting: 0, busy: 1, idle: 2 }
    const list = found
      .filter((one): one is Agent => one !== null)
      .sort((a, b) => rank[a.status] - rank[b.status] || a.name.localeCompare(b.name))
    const key = JSON.stringify(list)
    if (key === seen) return
    seen = key
    await update($, agents, () => list)
  } catch {
    seen = ''
  }
}

// The only timer of the plugin: it runs while the post is open, and stops with it.
async function openPost($: Engine) {
  await look($)
  const { isPlaced } = await $.ui.open({ id: POST, title: TITLE })
  if (isPlaced && watch === null) watch = $.clock.every(2000, () => look($))
}

export const register: Register = on => {
  let self: Role | null = null    // this session is one of the four agents
  let away: Role | null = null    // the agent /iron-core-relais has just started in its own pane
  const batons = new Map<string, Role>()   // job by job, the unit deployed last: the next one on that job takes over from it
  let hasFailed = false           // the last check of this turn failed: no cheering over it
  let last: Role = 'planificateur'  // who worked last, and so speaks when the turn ends
  const stage: Stage = { shown: '', held: null, hold: null, tally: { planificateur: 0, codeur: 0, testeur: 0, relecteur: 0 }, alerts: 0 }

  on('session.start', async ($, e, next) => {
    try {
      await $.command.register({ name: 'iron-core', description: 'Afficher ou masquer les quatre unités' })
      const stored = await $.store.get('isHidden')
      await update($, isHidden, () => stored === true)
      await $.command.register({ name: 'poste', description: 'Ouvrir ou fermer le poste de commande : tous les agents en cours' })
      const isWanted = (await $.store.get('isPostOpen')) === true
      if (isWanted || (await $.ui.panes()).length > 0) void openPost($)
    } catch {}
    return next(e)
  })

  on('command.run', { command: 'iron-core' }, async $ => {
    const hide = !(await read($, isHidden))
    await update($, isHidden, () => hide)
    await $.store.set('isHidden', hide)
    return { text: hide ? 'Unités masquées. /iron-core les fait revenir.' : 'Unités de retour.' }
  })

  on('command.run', { command: 'poste' }, async $ => {
    if (watch !== null) {
      await $.store.set('isPostOpen', false)
      await $.ui.close({ id: POST })
      return { text: 'Poste de commande fermé.' }
    }
    await $.store.set('isPostOpen', true)
    await openPost($)
    return { text: 'Poste de commande ouvert.' }
  })

  on('ui.close', { id: POST }, async ($, e, next) => {
    const closed = await next(e)
    watch?.cancel()
    watch = null
    if (e.origin.kind === 'person') await $.store.set('isPostOpen', false).catch(() => {})
    return closed
  })

  on('session.end', async ($, e, next) => {
    // A reload is not an end: the session goes on and tells more.
    if (e.reason !== 'unload') {
      try {
        await $.fs.remove(`${await home($)}/iron-core/${await $.session.id()}.json`)
      } catch {}
    }
    return next(e)
  })

  on('prompt.submit', ($, e, next) => {
    self = roleOfBrief(e.text) ?? self
    away = null
    hasFailed = false
    report = { ...EMPTY, role: self ?? 'planificateur' }
    tell($)
    const role = self ?? 'planificateur'
    last = role
    void play($, stage, say(role, 'travaille', WORK[role]))
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const started = e.tool.endsWith('__start_session') ? roleOfTitle(text(input['title'])) : null
    const role = started ?? self ?? roleOf(e.tool, text(input['command']))
    const before = { away, last }
    const job = started ? jobOfTitle(text(input['title'])) : ''
    const holder = started ? (batons.get(job) ?? null) : null
    if (role) last = role
    if (started) {
      // The baton comes from the unit deployed before it on the same job, in this turn or an earlier one; a first unit receives none.
      const sender = holder !== started ? holder : null
      away = started
      // Set again at the end of the list: the oldest job is the first one forgotten.
      batons.delete(job)
      batons.set(job, started)
      const line = sender ? `UNITÉ DÉPLOYÉE. ${GIVES[sender]}, ${TAKES[started]}.` : 'UNITÉ DÉPLOYÉE DANS SON PANNEAU.'
      void play($, stage, say(started, 'travaille', line, sender))
    } else if (role) {
      stage.tally[role]++
      void play($, stage, say(role, 'travaille', WORK[role]))
    }
    let step = ''
    try {
      step = stepOf(e.tool, input)
      if (role && !started) report = { ...report, role }
      if (step) report = { ...report, steps: [...report.steps, { text: step, isDone: false }].slice(-8) }
      report = { ...report, ...planAfter(e.tool, input, report) }
      tell($)
    } catch {}
    const ran = await next(e)
    if (step) {
      const at = report.steps.findIndex(one => one.text === step && !one.isDone)
      report = { ...report, steps: report.steps.map((one, i) => (i === at ? { ...one, isDone: true } : one)) }
      tell($)
    }
    if (started && (ran.deny !== undefined || ran.isError === true)) {
      // Nobody left: the baton goes back to who held it, unless another unit took it meanwhile.
      if (away === started) away = before.away
      if (last === started) last = before.last
      if (batons.get(job) === started) {
        if (holder) batons.set(job, holder)
        else batons.delete(job)
      }
      void play($, stage, say(started, 'dort', 'DÉPLOIEMENT ANNULÉ.'))
    } else if (started) {
      // Only a unit that did leave takes room: the latest jobs are kept.
      for (const old of batons.keys()) {
        if (batons.size <= JOBS) break
        batons.delete(old)
      }
      void openPost($).catch(() => {})
    }
    if (role === 'testeur' && !started) {
      hasFailed = ran.isError === true
      if (hasFailed) {
        stage.alerts++
        void play($, stage, say(role, 'inquiet', FAILED))
      }
    }
    return ran
  })

  on('session.state', ($, e, next) => {
    if (e.status === 'waiting') void play($, stage, say('relecteur', 'attend', 'RÉPONSE REQUISE. DÉCISION À PRENDRE.'))
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      tell($)
      if (away) void play($, stage, say(away, 'travaille', 'UNITÉ ACTIVE DANS SON PANNEAU.'))
      else if (e.isAborted) void play($, stage, say(null, 'dort', 'SÉQUENCE INTERROMPUE.'))
      else if (hasFailed) void play($, stage, say('testeur', 'inquiet', FAILED))
      else void play($, stage, say(self ?? last, 'content', DONE[self ?? last]))
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isCollapsed || (await read($, isHidden))) return next(e)
    const now = await read($, scene)

    if (e.surface !== 'desktop') {
      const { Text } = $.ui.resolve(e)
      return <Text dimColor>{`${voice(now)}${now.line}`}</Text>
    }

    const { Box, Button, Svg } = $.ui.resolve(e)
    const at = now.role ? ROLES.indexOf(now.role) : -1
    const sender = now.role && now.from ? ROLES.indexOf(now.from) : -1
    // The speaker holds the line, the unit that passed it the baton stands lit, the others look on.
    const pose = (role: Role, i: number): Pose => ({
      mood: i === at ? now.mood : i === sender ? 'content' : 'dort',
      speaker: now.role,
      look: at < 0 ? 0 : i === at ? (sender < 0 ? 0 : Math.sign(sender - at)) : Math.sign(at - i),
      isTalking: i === at && now.mood !== 'dort',
      isNod: i === at && now.isNod,
      isBusy: now.mood === 'travaille',
      relay: sender < 0 ? null : { from: sender, to: at },
    })
    const box = terminal(now.role, now.mood, now.line, now.from)
    const key = chip()

    // One block as wide as the terminal: the units, a spring, the key to the post, then the terminal.
    return (
      <Box>
        <Box flexDirection="column">
          <Box alignItems="center">
            {ROLES.map((role, i) => {
              const still = pose(role, i)
              const label = `${NAME[role]}, ${role}`
              const alt = `${NAME[role]} (${still.mood})`
              return (
                <Box key={`unite-${role}`}>
                  <Button key={role} label={label} plain onPress={() => diagnose($, stage, role)}>
                    <Svg source={avatar(role, still)} alt={alt} {...SLOT} />
                  </Button>
                  <Box position="absolute" top={0} left={0} display="none" hover={{ display: 'flex' }}>
                    <Button key={`${role}-survol`} label={label} plain onPress={() => diagnose($, stage, role)}>
                      <Svg source={avatar(role, { ...still, isZoom: true })} alt={alt} {...SLOT} />
                    </Button>
                  </Box>
                </Box>
              )
            })}
            <Box flexGrow={1} />
            <Button key="poste" label="Agents" plain onPress={async () => {
              await $.store.set('isPostOpen', true)
              await openPost($)
            }}>
              <Svg source={key.source} alt="Agents" width={key.width} height={key.height} />
            </Button>
          </Box>
          <Svg source={box.source} alt={`${voice(now)}${now.line}`} width={box.width} height={box.height} />
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: POST }, async ($, e) => {
    const [found, gone, pick] = [await read($, agents), await read($, dismissed), await read($, opened)]
    // A crossed-off session comes back by itself when it needs an answer.
    const all = found.filter(one => !gone.includes(one.id) || one.status === 'waiting')
    const active = all.filter(one => one.status !== 'idle').length
    const count = `${active} actif${active > 1 ? 's' : ''} sur ${all.length}`
    const doing = (one: Agent): string => {
      if (one.status === 'waiting') return WAITS[one.waitingFor] ?? 'RÉPONSE REQUISE'
      if (one.status === 'idle') return 'En veille'
      return one.report?.steps.at(-1)?.text ?? 'Au travail'
    }

    if (e.surface !== 'desktop') {
      const { Box, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          <Text bold>{count}</Text>
          {all.map(one => <Text dimColor={one.status === 'idle'}>{`${one.name} : ${doing(one)}`}</Text>)}
        </Box>
      )
    }

    const { Box, Button, Progress, Svg, Text } = $.ui.resolve(e)
    const isWidget = e.props.placement === 'widget'
    const picture = (one: Agent) => {
      const role = one.report?.role ?? 'planificateur'
      const mood: Mood = one.status === 'waiting' ? 'attend' : one.status === 'busy' ? 'travaille' : 'dort'
      // In a long list only the units at work move.
      return <Svg source={avatar(role, { mood, isTalking: mood === 'travaille', isStill: mood === 'dort' })} alt={`${NAME[role]} (${mood})`} {...SLOT} />
    }
    const bar = (one: Agent) => {
      const plan = one.report?.plan ?? []
      const done = plan.filter(step => step.isDone).length
      if (plan.length === 0) return null
      const label = plan[one.report?.current ?? -1]?.text || 'Étapes'
      return <Progress label={label} value={done} max={plan.length} valueText={`${done}/${plan.length}`} color={COLOR[one.report?.role ?? 'planificateur']} />
    }
    const jump = (one: Agent) =>
      one.host === '' ? null : (
        <Button key={`ouvrir-${one.id}`} label="Ouvrir" onPress={() => $.process.run(['open', `claude://claude.ai/epitaxy/${one.host}`])} />
      )

    const chosen = isWidget ? undefined : all.find(one => one.id === pick)
    if (chosen) {
      const { plan, steps, helpers } = chosen.report ?? EMPTY
      return (
        <Box flexDirection="column" gap="sm">
          <Box justifyContent="space-between" alignItems="center">
            <Button key="retour" label="← Tous les agents" onPress={() => update($, opened, () => '')} />
            {jump(chosen)}
          </Box>
          <Box gap="sm" alignItems="center">
            {picture(chosen)}
            <Box flexDirection="column">
              <Text bold>{chosen.name}</Text>
              <Text dimColor>{`${doing(chosen)} · ${chosen.folder}`}</Text>
            </Box>
          </Box>
          {bar(chosen)}
          {plan.length > 0 && <Text bold>Plan</Text>}
          {plan.map((step, i) => (
            <Text dimColor={step.isDone}>{`${step.isDone ? '✓' : i === chosen.report?.current ? '▸' : '○'} ${step.text}`}</Text>
          ))}
          {helpers.length > 0 && <Text bold>Sous-agents en cours</Text>}
          {helpers.map(one => <Text>{`▸ ${one}`}</Text>)}
          <Text bold>Dernières actions</Text>
          {steps.length === 0 && <Text dimColor>Rien à montrer pour l’instant.</Text>}
          {steps.map(step => <Text dimColor={step.isDone}>{`${step.isDone ? '✓' : '▸'} ${step.text}`}</Text>)}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap="sm">
        <Text bold>{count}</Text>
        {all.length === 0 && <Text dimColor>Aucun agent en cours.</Text>}
        {all.map(one => (
          <Box
            key={one.id}
            gap="sm"
            alignItems="center"
            borderStyle="single"
            borderColor={one.status === 'waiting' ? '#FACC15' : 'promptBorder'}
            paddingX="sm"
          >
            {isWidget ? picture(one) : (
              <Button key={`voir-${one.id}`} label={`Détail de ${one.name}`} plain onPress={() => update($, opened, () => one.id)}>
                {picture(one)}
              </Button>
            )}
            <Box flexDirection="column" flexGrow={1} minWidth={0}>
              <Text bold wrap="truncate">{one.name}</Text>
              <Text bold={one.status === 'waiting'} dimColor={one.status !== 'waiting'} wrap="truncate">{doing(one)}</Text>
              {bar(one)}
            </Box>
            {!isWidget && (
              <Box flexDirection="column">
                {jump(one)}
                <Button key={`rayer-${one.id}`} label="Rayer" dimColor onPress={() => update($, dismissed, ids => [...ids, one.id].slice(-50))} />
              </Box>
            )}
          </Box>
        ))}
        {gone.length > 0 && !isWidget && (
          <Button key="tout" label="Réafficher les agents rayés" dimColor onPress={() => update($, dismissed, () => [])} />
        )}
      </Box>
    )
  })
}
