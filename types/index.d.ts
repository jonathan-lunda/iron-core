export type Role = 'planificateur' | 'codeur' | 'testeur' | 'relecteur'
export type Mood = 'dort' | 'travaille' | 'attend' | 'content' | 'inquiet'
/**
 * What the band shows: who speaks, in which state, and its line. `from` is the unit that has just
 * passed the baton to `role` in a relay; `isNod` marks the diagnostic a click asked for.
 */
export type Scene = { role: Role | null; mood: Mood; line: string; from: Role | null; isNod: boolean }

export type Step = { text: string; isDone: boolean }
/** What one session tells the others about itself: a small file, `<session id>.json`. */
export type Report = { role: Role; steps: Step[]; plan: Step[]; current: number; helpers: string[] }
/** One session as the command post shows it: the engine's record and the session's own report. */
export type Agent = {
  id: string
  host: string
  name: string
  folder: string
  status: 'busy' | 'waiting' | 'idle'
  waitingFor: string
  report: Report | null
}

declare module 'claude-code' {
  interface PluginState {
    'iron-core': {
      scene: Shaped<Scene>
      isHidden: boolean
      agents: Shaped<Agent[]>
      dismissed: Shaped<string[]>
      opened: string
    }
  }
}
