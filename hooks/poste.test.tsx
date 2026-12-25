import { expect, mock, test } from 'claude-code/testing'

import { EMPTY, agentOf, planAfter, reportOf, stepOf } from './agents'

const PANE = {
  plugin: 'iron-core', component: 'Pane', requestId: 'poste',
  props: { title: 'Poste', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const
const SESSIONS: Record<string, unknown> = {
  '11.json': { sessionId: 'aaaaaaaa-1', hostSessionId: 'local_aaaaaaaa', name: '2/4 Codeur : favoris', cwd: '/x/site', status: 'busy', messagingSocketPath: 'SECRET' },
  '12.json': { sessionId: 'bbbbbbbb-2', hostSessionId: 'local_bbbbbbbb', name: 'Portfolio', cwd: '/x/p', status: 'waiting', waitingFor: 'permission prompt' },
  '13.json': { sessionId: 'cccccccc-3', name: 'Ancienne', cwd: '/x/z', status: 'idle' },
}
const REPORT = { role: 'codeur', steps: [{ text: 'Modifier site.js', isDone: false }], plan: [{ text: 'Lire', isDone: true }, { text: 'Coder', isDone: false }], current: 1, helpers: ['Chercher les tests'] }

const engine = (on: any) => {
  const seen = { runs: [] as any[], writes: [] as any[], reads: 0, stored: {} as Record<string, unknown> }
  const clock = mock.clock(on)
  mock.env(on, { HOME: '/h' })
  on('command.register', () => ({ value: { command: 'x' } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 'aaaaaaaa-1' }))
  on('agent.list', () => ({ value: [] }))
  on('store.get', (_: any, e: any) => ({ value: seen.stored[e.key] }))
  on('store.set', (_: any, e: any) => { seen.stored[e.key] = e.value; return { value: undefined } })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('ui.close', () => ({ value: undefined }))
  on('fs.list', () => ({ value: Object.keys(SESSIONS).map(name => ({ name, kind: 'file', size: 1 })) }))
  on('fs.read', (_: any, e: any) => {
    seen.reads++
    const name = e.path.split('/').pop()
    if (e.path.includes('/sessions/')) return { value: JSON.stringify(SESSIONS[name]) }
    return { value: name === 'aaaaaaaa-1.json' ? JSON.stringify(REPORT) : '' }
  })
  on('fs.write', (_: any, e: any) => { seen.writes.push(e); return { value: undefined } })
  on('process.run', (_: any, e: any) => { seen.runs.push(e.argv); return { value: { exitCode: 0, stdout: '', stderr: '' } } })
  on('tool.call', () => ({ result: 'ok' }))
  return { seen, clock }
}
const shows = async (ui: any, words: RegExp) => Boolean(await ui.find({ type: 'Text', text: words }))

test('le poste montre chaque agent, celui qui attend en premier', async ($: any, on: any) => {
  engine(on)
  await $.command.run({ command: 'poste', args: '' })
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile']) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await shows(ui, /2 actifs sur 3/)).toBe(true)
    expect(await shows(ui, /AUTORISATION REQUISE/)).toBe(true)
    expect(await shows(ui, /Modifier site\.js/)).toBe(true)
    await ui.unmount()
  }
  const widget = await $.ui.mount({ ...PANE, props: { ...PANE.props, placement: 'widget' }, surface: 'desktop' })
  expect(await shows(widget, /Portfolio/)).toBe(true)
  await widget.unmount()
})

test('détail, ouverture et rayure', async ($: any, on: any) => {
  const { seen } = engine(on)
  await $.command.run({ command: 'poste', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'voir-aaaaaaaa-1' })
  expect(await shows(ui, /▸ Coder/)).toBe(true)
  expect(await shows(ui, /Chercher les tests/)).toBe(true)
  await ui.press({ key: 'ouvrir-aaaaaaaa-1' })
  expect(seen.runs).toEqual([['open', 'claude://claude.ai/epitaxy/local_aaaaaaaa']])
  await ui.press({ key: 'retour' })
  await ui.press({ key: 'rayer-cccccccc-3' })
  expect(await shows(ui, /Ancienne/)).toBe(false)
  await ui.press({ key: 'tout' })
  expect(await shows(ui, /Ancienne/)).toBe(true)
  await ui.unmount()
})

test('la minuterie s’arrête avec le poste', async ($: any, on: any) => {
  const { seen, clock } = engine(on)
  await clock.advance(20000)
  expect(seen.reads).toBe(0)
  await $.command.run({ command: 'poste', args: '' })
  await clock.advance(4100)
  expect(seen.reads > 6).toBe(true)
  await $.command.run({ command: 'poste', args: '' })
  const before = seen.reads
  await clock.advance(20000)
  expect(seen.reads).toBe(before)
})

test('cent actions, une seule petite écriture, sans commande ni secret', async ($: any, on: any) => {
  const { seen, clock } = engine(on)
  for (let i = 0; i < 100; i++) await $.tool.call({ tool: 'Bash', command: 'curl -H "Authorization: SECRET"', description: 'Vérifier le site' })
  expect(seen.writes.length).toBe(0)
  await clock.advance(1600)
  expect(seen.writes.length).toBe(1)
  const said = JSON.stringify(seen.writes[0])
  expect(said.includes('Vérifier le site')).toBe(true)
  expect(said.includes('SECRET')).toBe(false)
  expect(said.length < 2000).toBe(true)
})

test('lecture prudente des fichiers', () => {
  expect(agentOf('{')).toBe(null)
  expect(agentOf('{"sessionId":"../../x"}')).toBe(null)
  expect(agentOf('{"sessionId":"aaaaaaaa","hostSessionId":"x; rm"}')?.host).toBe('')
  expect(JSON.stringify(agentOf(JSON.stringify(SESSIONS['11.json']))).includes('SECRET')).toBe(false)
  expect(reportOf('{"role":"pirate"}')).toBe(null)
  expect(stepOf('mcp__ccd_turn__wrap_up', {})).toBe('')
})

test('la progression suit la liste des tâches', () => {
  const tool = 'mcp__ccd_turn__update_plan'
  const items = [{ content: 'A', status: 'in_progress' }, { content: 'B', status: 'pending' }, { content: 'C', status: 'pending' }]
  let now = { ...EMPTY, ...planAfter(tool, { items }, EMPTY) }
  const state = () => `${now.plan.filter(step => step.isDone).length}/${now.plan.length} @${now.current}`
  expect(state()).toBe('0/3 @0')
  now = { ...now, ...planAfter(tool, { advance: true }, now) }
  expect(state()).toBe('1/3 @1')
  now = { ...now, ...planAfter(tool, { done: [2], start: 3 }, now) }
  expect(state()).toBe('2/3 @2')
  now = { ...now, ...planAfter('mcp__ccd_turn__wrap_up', {}, now) }
  expect(state()).toBe('3/3 @-1')
  expect(planAfter('Bash', {}, now)).toBe(null)
  expect(planAfter('TodoWrite', { todos: [] }, now)?.plan.length).toBe(0)
})
