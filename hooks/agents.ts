import type { Agent, Report, Role, Step } from '../types'

const ROLES: readonly string[] = ['planificateur', 'codeur', 'testeur', 'relecteur']
export const EMPTY: Report = { role: 'planificateur', steps: [], plan: [], current: -1, helpers: [] }

type Fields = Record<string, unknown>
const fields = (value: unknown): Fields => (typeof value === 'object' && value !== null ? (value as Fields) : {})
const text = (value: unknown, max = 90): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const base = (path: unknown): string => text(path, 400).split('/').pop() ?? ''

/** A tool call in a few words. Never the command itself: it may hold a secret. */
export function stepOf(tool: string, input: Fields): string {
  if (tool === 'Read') return `Lire ${base(input['file_path'])}`
  if (tool === 'Write') return `Créer ${base(input['file_path'])}`
  if (tool === 'Edit' || tool === 'NotebookEdit') return `Modifier ${base(input['file_path'] ?? input['notebook_path'])}`
  if (tool === 'Bash') return text(input['description']) || 'Lancer une commande'
  if (tool === 'Agent') return `Agent : ${text(input['description']) || 'sans titre'}`
  if (tool === 'Skill') return `Skill ${text(input['skill'])}`
  if (tool.endsWith('__start_session')) return `Session : ${text(input['title']) || 'sans titre'}`
  // The lists that only follow the work are not work.
  if (/^(TodoWrite|ToolSearch|TaskCreate|TaskUpdate)$|^mcp__ccd_turn__/.test(tool)) return ''
  return text(tool.replace(/^mcp__.*__/, '').replace(/_/g, ' '))
}

/** The plan after a task-list call, or null when the call is not one. */
export function planAfter(tool: string, input: Fields, before: Report): Pick<Report, 'plan' | 'current'> | null {
  // The turn's wrap-up checks the whole list off.
  if (tool === 'mcp__ccd_turn__wrap_up') return { plan: before.plan.map(step => ({ ...step, isDone: true })), current: -1 }
  const whole = tool === 'TodoWrite' ? list(input['todos']) : tool === 'mcp__ccd_turn__update_plan' ? list(input['items']) : null
  if (whole === null) return null
  if (whole.length > 0 || Array.isArray(input['todos'] ?? input['items'])) {
    const rows = whole.slice(0, 30).map(fields)
    return {
      plan: rows.map(row => ({ text: text(row['content']), isDone: row['status'] === 'completed' })),
      current: rows.findIndex(row => row['status'] === 'in_progress'),
    }
  }
  const done = new Set(list(input['done']).map(Number))
  if (input['advance'] === true) done.add(before.current + 1)
  const plan = before.plan.map((step, i) => (done.has(i + 1) ? { ...step, isDone: true } : step))
  const start = Number(input['start'])
  const current = start >= 1 ? start - 1 : done.has(before.current + 1) ? plan.findIndex(step => !step.isDone) : before.current
  return { plan, current }
}

const steps = (value: unknown): Step[] =>
  list(value).slice(0, 30).map(fields).map(one => ({ text: text(one['text']), isDone: one['isDone'] === true }))

const parse = (json: string): Fields => {
  try {
    return fields(JSON.parse(json))
  } catch {
    return {}   // being written right now: the next look reads it
  }
}

export function reportOf(json: string): Report | null {
  const raw = parse(json)
  const role = raw['role']
  if (typeof role !== 'string' || !ROLES.includes(role)) return null
  return {
    role: role as Role,
    steps: steps(raw['steps']),
    plan: steps(raw['plan']),
    current: typeof raw['current'] === 'number' ? raw['current'] : -1,
    helpers: list(raw['helpers']).slice(0, 8).map(one => text(one)),
  }
}

/** The engine's record of a live session; only what the post shows is kept. */
export function agentOf(json: string): Omit<Agent, 'report'> | null {
  const raw = parse(json)
  const id = text(raw['sessionId'])
  if (!/^[\w-]{8,64}$/.test(id)) return null
  const host = text(raw['hostSessionId'])
  const status = raw['status']
  return {
    id,
    host: /^local_[\w-]{8,64}$/.test(host) ? host : '',
    name: text(raw['name'], 60) || 'Session sans titre',
    folder: base(raw['cwd']).slice(0, 40),
    status: status === 'busy' || status === 'waiting' ? status : 'idle',
    waitingFor: text(raw['waitingFor'], 40),
  }
}
