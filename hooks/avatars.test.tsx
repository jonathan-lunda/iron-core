import { expect, mock, test } from 'claude-code/testing'

import type { Mood, Role } from '../types'
import { ROLES, avatar, terminal } from './sprites'
import type { Pose } from './sprites'

const MOODS: Mood[] = ['dort', 'travaille', 'attend', 'content', 'inquiet']
const BAND = {
  plugin: 'iron-core',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const
const PANE = {
  plugin: 'iron-core', component: 'Pane', requestId: 'poste',
  props: { title: 'Poste', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const
const SESSIONS: Record<string, unknown> = {
  '11.json': { sessionId: 'aaaaaaaa-1', name: '2/4 Codeur : favoris', cwd: '/x/site', status: 'busy' },
  '13.json': { sessionId: 'cccccccc-3', name: 'Ancienne', cwd: '/x/z', status: 'idle' },
}

const engine = (on: any, ran: unknown = { result: {} }) => {
  const clock = mock.clock(on)
  mock.env(on, { HOME: '/h' })
  on('command.register', () => ({ value: { command: 'iron-core' } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 'aaaaaaaa-1' }))
  on('agent.list', () => ({ value: [] }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.panes', () => ({ value: [] }))
  on('fs.list', () => ({ value: Object.keys(SESSIONS).map(name => ({ name, kind: 'file', size: 1 })) }))
  on('fs.read', (_: any, e: any) => ({ value: e.path.includes('/sessions/') ? JSON.stringify(SESSIONS[e.path.split('/').pop()]) : '' }))
  on('fs.write', () => ({ value: undefined }))
  on('tool.call', () => (typeof ran === 'function' ? ran() : ran))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  return clock
}
const pictures = async (ui: any) => (await ui.findAll({ type: 'Svg' })) as { props: { alt: string; source: string } }[]
/** The picture of one unit as the band draws it at rest, then the one under the pointer. */
const drawn = async (ui: any, role: Role) => {
  const [still, hovered] = (await ui.findAll({ type: 'Button' }))
    .filter((one: any) => one.key === role || one.key === `${role}-survol`)
    .map((one: any) => one.children[0].props.source as string)
  return { still: still ?? '', hovered: hovered ?? '' }
}
const line = async (ui: any) => (await pictures(ui)).at(-1)?.props.alt ?? ''
const start = ($: any, title: string) => $.tool.call({ tool: 'mcp__ccd_session__start_session', title })

// A picture is XML: every tag closes, in order.
const isWellFormed = (svg: string): boolean => {
  const open: string[] = []
  for (const [, slash, name, , self] of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:"[^"]*"|[^>"])*?)(\/?)>/g)) {
    if (self) continue
    if (!slash) open.push(name ?? '')
    else if (open.pop() !== name) return false
  }
  return open.length === 0
}
const WELCOME = '@media (prefers-reduced-motion:no-preference){'
/** Every property a picture moves: in the keyframes of what glides once, in the classes of what lasts. */
const animated = (svg: string): string[] => {
  const found = new Set<string>()
  const blocks = [...svg.matchAll(/@keyframes [a-z]+\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(one => one[1] ?? '')
  blocks.push(/@media \(prefers-reduced-motion:no-preference\)\{((?:[^{}]*\{[^{}]*\})*)\}/.exec(svg)?.[1] ?? '')
  for (const frames of blocks) {
    for (const [, body] of frames.matchAll(/\{([^{}]*)\}/g)) {
      for (const rule of (body ?? '').split(';')) if (rule.includes(':')) found.add(rule.slice(0, rule.indexOf(':')).trim())
    }
  }
  return [...found].sort()
}
/** The steps of a picture: the classes each one puts on, the seconds of one round, and how many rounds. */
const stepped = (svg: string) => [...svg.matchAll(/<animate [^>]*>/g)].map(([tag]) => {
  const read = /^<animate attributeName="class" calcMode="discrete" values="([^"]+)"(?: keyTimes="([^"]+)")? dur="([\d.]+)s" repeatCount="(\d+)"\/>$/.exec(tag)
  return { tag, values: read?.[1]?.split(';') ?? [], times: read?.[2]?.split(';').map(Number) ?? [], seconds: Number(read?.[3]), rounds: Number(read?.[4]) }
})
const POSES: Pose[] = [
  ...MOODS.map(mood => ({ mood })),
  { mood: 'travaille', isTalking: true, look: 1 },
  { mood: 'inquiet', isTalking: true, look: -1 },
  { mood: 'content', isNod: true, isTalking: true },
  { mood: 'dort', isZoom: true },
  { mood: 'travaille', relay: { from: 0, to: 3 }, isTalking: true },
  { mood: 'dort', relay: { from: 3, to: 0 }, look: -1 },
]

test('quatre bustes en calques, bien formés, dans la limite d’une image', () => {
  for (const role of ROLES) {
    for (const pose of POSES) {
      const svg = avatar(role, pose)
      expect(isWellFormed(svg)).toBe(true)
      expect(svg.includes('viewBox="0 0 64 64"')).toBe(true)
      for (const layer of ['avatar-head', 'avatar-eyes', 'avatar-mouth']) expect(svg.includes(`class="${layer}"`)).toBe(true)
      expect(svg.length < 16000).toBe(true)
      expect(/<image|href=|<script|url\(http/.test(svg)).toBe(false)
    }
  }
  const different = new Set(ROLES.map(role => avatar(role, { mood: 'dort', isStill: true })))
  expect(different.size).toBe(4)
})

test('le mouvement ne touche que transform et opacity', () => {
  const allowed = ['animation-timing-function', 'opacity', 'transform']
  for (const role of ROLES) {
    for (const pose of POSES) {
      const svg = avatar(role, pose)
      for (const property of animated(svg)) expect(allowed.includes(property)).toBe(true)
      // What lasts only swaps classes: nothing else of the drawing is rewritten on the way.
      for (const step of stepped(svg)) expect(step.values.length >= 2).toBe(true)
    }
  }
  expect(animated(avatar('codeur', { mood: 'travaille', isTalking: true }))).toEqual(['opacity', 'transform'])
  for (const mood of MOODS) {
    for (const property of animated(terminal('codeur', mood, 'LIGNE').source)) expect(allowed.includes(property)).toBe(true)
  }
})

test('chaque unité flotte et cligne à son rythme, toutes les 4 à 6 secondes', () => {
  const floats = new Set<string>()
  const blinks = new Set<number>()
  for (const role of ROLES) {
    const svg = avatar(role, { mood: 'dort' })
    const [float, blink] = stepped(svg)
    expect(svg.includes(`<g class="av">${float?.tag}`)).toBe(true)
    expect(svg.includes(`<g class="avatar-eyes" opacity=".6">${blink?.tag}`)).toBe(true)

    // The breath: a rise and a fall of two pixels, translateY alone, one height each half second.
    const names = float?.values.map(value => /^av (f\d+)$/.exec(value)?.[1] ?? '?') ?? []
    expect(float?.seconds).toBe(names.length / 2)
    expect(new Set(names).size).toBe(names.length)
    const heights = names.map(name => Number(new RegExp(`\\.${name}\\{transform:translateY\\((-?[\\d.]+)px\\)\\}`).exec(svg)?.[1]))
    expect(heights.every(height => Number.isFinite(height))).toBe(true)
    expect(Math.max(...heights) - Math.min(...heights)).toBe(2)
    floats.add(`${float?.seconds} ${names[0]}`)

    // The blink: shut for a tenth of a second, on a half second so it falls in with a breath.
    expect(blink?.values).toEqual(['avatar-eyes', 'avatar-eyes shut', 'avatar-eyes'])
    const every = blink?.seconds ?? 0
    expect(every >= 4 && every <= 6).toBe(true)
    const [, shut = 0, open = 0] = blink?.times ?? []
    expect(Math.abs(shut * every * 2 - Math.round(shut * every * 2)) < 0.01).toBe(true)
    expect(Math.abs((open - shut) * every - 0.1) < 0.01).toBe(true)
    expect(svg.includes('.shut{transform:scaleY(.08)}')).toBe(true)
    blinks.add(every)
  }
  expect(floats.size).toBe(4)
  expect(blinks.size).toBe(4)
})

test('ce qui dure avance par paliers sur une même grille, et se met en veille après cinq minutes', () => {
  const sources = [
    ...ROLES.flatMap(role => POSES.map(pose => ({ svg: avatar(role, pose), isBusy: pose.mood === 'travaille' }))),
    ...MOODS.map(mood => ({ svg: terminal('codeur', mood, 'LIGNE').source, isBusy: mood === 'travaille' })),
  ]
  let count = 0
  for (const { svg, isBusy } of sources) {
    // Nothing runs for ever, and nothing that lasts glides: a picture left alone comes to rest.
    expect(svg.includes('infinite')).toBe(false)
    const rules = svg.split(WELCOME)[1] ?? ''
    for (const step of stepped(svg)) {
      count++
      expect(Number.isFinite(step.seconds) && step.rounds >= 1).toBe(true)
      // Quarter seconds for a voice, half seconds for the rest: pictures drawn together change together.
      expect(Number.isInteger(step.seconds * 4)).toBe(true)
      // Five minutes, or half an hour while work is in progress: then the picture rests.
      expect(step.seconds * step.rounds <= (isBusy ? 1806 : 306)).toBe(true)
      if (step.times.length) {
        expect(step.times.length).toBe(step.values.length)
        expect(step.times[0]).toBe(0)
        expect(step.times.every((time, i) => time < 1 && (i === 0 || time > (step.times[i - 1] ?? 1)))).toBe(true)
      }
      // Every class a step puts on is one the picture knows.
      for (const name of step.values.flatMap(value => value.split(' ').slice(1))) {
        expect(rules.includes(/^v\d$/.test(name) ? `.${name} .s` : `.${name}{`)).toBe(true)
      }
    }
  }
  expect(count > 100).toBe(true)
  // A unit at rest breathes for five minutes, and for half an hour beside one that works;
  // a unit that only says its line speaks for six seconds, one that works for as long as it breathes.
  const breath = (pose: Pose) => { const [first] = stepped(avatar('testeur', pose)); return (first?.seconds ?? 0) * (first?.rounds ?? 0) }
  expect(breath({ mood: 'dort' })).toBe(300)
  expect(breath({ mood: 'dort', isBusy: true })).toBe(1800)
  expect(breath({ mood: 'travaille', isTalking: true })).toBe(1800)
  const voice = (pose: Pose) => stepped(avatar('testeur', pose)).find(step => step.values[0] === 'zo v0')
  expect((voice({ mood: 'travaille', isTalking: true })?.rounds ?? 0) * 1.5).toBe(1800)
  expect((voice({ mood: 'content', isTalking: true })?.rounds ?? 0) * 1.5).toBe(6)
  expect(voice({ mood: 'dort' })).toBeUndefined()
  const [bars] = stepped(terminal('codeur', 'travaille', 'LIGNE').source)
  expect([bars?.seconds, bars?.rounds]).toEqual([3, 600])
})

test('sans mouvement : une image fixe reste complète', () => {
  for (const role of ROLES) {
    const fixed = avatar(role, { mood: 'attend', isStill: true, isTalking: true, look: 1, relay: { from: 0, to: 3 } })
    expect(fixed.includes('animation')).toBe(false)
    expect(fixed.includes('<animate')).toBe(false)
    expect(fixed.includes('class="pu"')).toBe(false)
    expect(fixed.includes('translateX(2px)')).toBe(true)

    // For someone who asked their system for less motion: what glides is cut, and the classes
    // the steps put on do nothing, since their rules stand only where motion is welcome.
    const moving = avatar(role, { mood: 'attend', isTalking: true, look: 1 })
    expect(moving.includes('@media (prefers-reduced-motion:reduce){*{animation:none!important}}')).toBe(true)
    const [before = '', after = ''] = moving.split(WELCOME)
    expect(/\.f\d+\{|\.shut\{|\.v\d |\.dim\{/.test(before)).toBe(false)
    expect(['.f0{', '.shut{', '.v0 .s', '.dim{'].every(rule => after.includes(rule))).toBe(true)
  }
  const busy = terminal('codeur', 'travaille', 'LIGNE').source
  expect(busy.includes('@media (prefers-reduced-motion:reduce){*{animation:none!important}}')).toBe(true)
  expect(/\.v\d /.test(busy.split(WELCOME)[0] ?? '')).toBe(false)
  expect((busy.split(WELCOME)[1] ?? '').includes('.v0 .s')).toBe(true)
  expect(terminal('codeur', 'content', 'LIGNE').source.includes('<animate')).toBe(false)
})

test('le faisceau traverse les portraits sans trou ni recouvrement', () => {
  /** When the pulse is lit in one picture, as two shares of the common period. */
  const lit = (svg: string): [number, number] | null => {
    const frames = /@keyframes q\{(.*?)\}\}/.exec(svg)?.[1]
    if (!frames) return null
    const on = [...frames.matchAll(/([\d.]+)%\{[^}]*opacity:1/g)].map(found => Number(found[1]))
    return [on[0] ?? -1, on[1] ?? -1]
  }
  for (const relay of [{ from: 0, to: 3 }, { from: 3, to: 1 }, { from: 1, to: 2 }]) {
    const way = Math.sign(relay.to - relay.from)
    const path = ROLES.filter((_, i) => (i - relay.from) * way >= 0 && (i - relay.to) * way <= 0)
    if (way < 0) path.reverse()
    const sources = path.map(role => avatar(role, { mood: 'dort', relay }))
    const periods = new Set(sources.map(svg => /animation:q ([\d.]+)s linear 3 forwards/.exec(svg)?.[1]))
    expect(periods.size).toBe(1)
    const windows = sources.map(lit)
    expect(windows[0]?.[0]).toBe(0)
    for (let i = 1; i < windows.length; i++) {
      expect(Math.abs((windows[i]?.[0] ?? 0) - (windows[i - 1]?.[1] ?? 99)) < 0.02).toBe(true)
    }
    // The pulse faces the way it travels, and a ring opens where it lands.
    for (const svg of sources) expect(svg.includes(`scale(${way} 1)`)).toBe(true)
    expect(sources.at(-1)?.includes('class="ri"')).toBe(true)
    expect(sources[0]?.includes('class="ri"')).toBe(false)
    for (const role of ROLES.filter(one => !path.includes(one))) {
      expect(avatar(role, { mood: 'dort', relay }).includes('class="pu"')).toBe(false)
    }
  }
  expect(avatar('codeur', { mood: 'dort', relay: { from: 1, to: 1 } }).includes('class="pu"')).toBe(false)
})

test('le terminal : assez large pour la rangée, le relais en titre, le texte protégé', () => {
  const short = terminal(null, 'dort', 'OK')
  expect(short.width >= 4 * 64 + 74).toBe(true)
  expect(short.height).toBe(52)
  const relay = terminal('testeur', 'travaille', 'UNITÉ DÉPLOYÉE.', 'codeur').source
  expect(relay.includes('VULKAN ▸ AEGIS')).toBe(true)
  expect(relay.includes('>RELAIS<')).toBe(true)
  expect(terminal('testeur', 'travaille', 'UNITÉ DÉPLOYÉE.', 'testeur').source.includes('▸')).toBe(false)
  const odd = terminal('codeur', 'travaille', 'a < b && c > d').source
  expect(odd.includes('a &lt; b &amp;&amp; c &gt; d')).toBe(true)
  expect(isWellFormed(odd)).toBe(true)
  expect(terminal('codeur', 'travaille', 'x'.repeat(120)).width > 900).toBe(true)
})

test('une rangée compacte : quatre portraits, un ressort, Agents, puis le terminal', async ($: any, on: any) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const tree: any = await ui.drawn()
  const block = tree.children[0]
  expect(block.props.flexDirection).toBe('column')
  const [row, below] = block.children
  expect(row.children.map((one: any) => one.props.key ?? (one.props.flexGrow === 1 ? 'ressort' : '?')))
    .toEqual(['unite-planificateur', 'unite-codeur', 'unite-testeur', 'unite-relecteur', 'ressort', 'poste'])
  expect(row.props.flexWrap).toBeUndefined()
  expect(below.type).toBe('Svg')
  expect(below.props.alt).toBe('QUATRE UNITÉS EN LIGNE.')
  // The key to the post is a drawn card, not a native grey button.
  const post = row.children.at(-1)
  expect(post.props.plain).toBe(true)
  expect(post.props.label).toBe('Agents')
  expect(post.children[0].type).toBe('Svg')
  await ui.press({ key: 'poste' })
  expect((await $.ui.mount({ ...PANE, surface: 'desktop' }).then((pane: any) => pane.find({ type: 'Text', text: /1 actif sur 2/ }))) !== undefined).toBe(true)
  await ui.unmount()
})

test('au survol : le portrait agrandi dans son halo, et le même clic', async ($: any, on: any) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const tree: any = await ui.drawn()
  const units = tree.children[0].children[0].children.slice(0, 4)
  for (const unit of units) {
    const [button, over] = unit.children
    expect(button.type).toBe('Button')
    expect(over.props).toMatchObject({ position: 'absolute', top: 0, left: 0, display: 'none' })
    expect(over.hover).toMatchObject({ display: 'flex' })
  }
  for (const role of ROLES) {
    const { still, hovered } = await drawn(ui, role)
    expect(still.includes('scale(1.07)')).toBe(false)
    expect(hovered.includes('.zo{transform-origin:32px 32px;transform:scale(1.07)}')).toBe(true)
  }
  await ui.press({ key: 'relecteur-survol' })
  expect(await line(ui)).toBe('NULL-X : ACCÈS BAS NIVEAU OUVERT. RÉVISIONS : 0.')
  await ui.unmount()
})

test('les trois autres regardent l’unité qui parle', async ($: any, on: any) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  for (const role of ROLES) expect((await drawn(ui, role)).still.includes('data-look="0"')).toBe(true)
  await $.tool.call({ tool: 'Write', file_path: '/a', content: 'b' })
  const looks: Record<Role, string> = { planificateur: '1', codeur: '0', testeur: '-1', relecteur: '-1' }
  for (const role of ROLES) {
    const { still } = await drawn(ui, role)
    expect(still.includes(`data-speaker="codeur" data-look="${looks[role]}"`)).toBe(true)
    // Only the unit that holds the line speaks: its visor, its mouth and its equaliser, beat after beat.
    expect(still.includes('<g class="zo"><animate attributeName="class" calcMode="discrete" values="zo v0;zo v1;zo v2;zo v3;zo v4;zo v5" dur="1.5s"')).toBe(role === 'codeur')
    expect(still.includes('.v0 .gl{opacity:1}')).toBe(role === 'codeur')
    // While one works, the four keep breathing for half an hour.
    const [breath] = stepped(still).filter(step => step.values[0]?.startsWith('av f'))
    expect((breath?.seconds ?? 0) * (breath?.rounds ?? 0) > 1790).toBe(true)
  }
  expect((await drawn(ui, 'planificateur')).still.includes('.lk{transform:translateX(2px)}')).toBe(true)
  expect((await drawn(ui, 'relecteur')).still.includes('.lk{transform:translateX(-2px)}')).toBe(true)
  await ui.unmount()
})

test('un clic : hochement, diagnostic pendant 3 secondes, puis la main est rendue', async ($: any, on: any) => {
  const clock = engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await $.tool.call({ tool: 'Write', file_path: '/a', content: 'b' })
  expect(await line(ui)).toBe('VULKAN : ALLOCATION DES THREADS. EXÉCUTION BRUTE EN COURS...')
  expect((await drawn(ui, 'testeur')).still.includes('@keyframes n{')).toBe(false)

  await ui.press({ key: 'testeur' })
  expect(await line(ui)).toBe('AEGIS : SENTINELLE ACTIVE. CONTRÔLES : 0. ALERTES : 0.')
  expect((await drawn(ui, 'testeur')).still.includes('.avatar-head{animation:n')).toBe(true)
  expect((await drawn(ui, 'codeur')).still.includes('data-speaker="testeur" data-look="1"')).toBe(true)

  // The session goes on meanwhile: the diagnostic keeps the terminal, the newest line waits.
  await $.tool.call({ tool: 'Bash', command: 'ls -la' })
  await clock.advance(2900)
  expect(await line(ui)).toBe('AEGIS : SENTINELLE ACTIVE. CONTRÔLES : 0. ALERTES : 0.')
  await clock.advance(200)
  expect(await line(ui)).toBe('AXIOM : CALCUL DE TOPOLOGIE ET MODÉLISATION DU GRAPHE...')
  expect((await drawn(ui, 'testeur')).still.includes('@keyframes n{')).toBe(false)
  await ui.unmount()
})

test('un clic au repos rend le repos, un second clic repart pour 3 secondes', async ($: any, on: any) => {
  const clock = engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'planificateur' })
  expect(await line(ui)).toBe('AXIOM : NOYAU STABLE. LECTURES : 0.')
  await clock.advance(2000)
  await ui.press({ key: 'codeur' })
  expect(await line(ui)).toBe('VULKAN : MOTEUR ARMÉ. EXÉCUTIONS : 0.')
  await clock.advance(2000)
  expect(await line(ui)).toBe('VULKAN : MOTEUR ARMÉ. EXÉCUTIONS : 0.')
  await clock.advance(1100)
  expect(await line(ui)).toBe('QUATRE UNITÉS EN LIGNE.')
  await ui.unmount()
})

test('le diagnostic compte ce que l’unité a fait', async ($: any, on: any) => {
  engine(on, { result: 'rouge', isError: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await $.tool.call({ tool: 'Read', file_path: '/a' })
  await ui.press({ key: 'testeur' })
  expect(await line(ui)).toBe('AEGIS : SENTINELLE ACTIVE. CONTRÔLES : 2. ALERTES : 2.')
  await ui.press({ key: 'planificateur' })
  expect(await line(ui)).toBe('AXIOM : NOYAU STABLE. LECTURES : 1.')
  await ui.unmount()
})

test('relais /iron-core-relais : un échange entre deux unités, un faisceau entre leurs portraits', async ($: any, on: any) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await start($, '1/4 Planificateur : favoris')
  expect(await line(ui)).toBe('AXIOM : UNITÉ DÉPLOYÉE DANS SON PANNEAU.')
  for (const role of ROLES) expect((await drawn(ui, role)).still.includes('class="pu"')).toBe(false)

  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('AXIOM ▸ VULKAN : UNITÉ DÉPLOYÉE. PLAN TRANSMIS, À TOI L\'EXÉCUTION.')
  for (const role of ROLES) {
    const { still, hovered } = await drawn(ui, role)
    const isLinked = role === 'planificateur' || role === 'codeur'
    expect(still.includes('class="pu"')).toBe(isLinked)
    expect(hovered.includes('class="pu"')).toBe(isLinked)
  }
  // The unit that passed the baton stays lit, the one that takes it looks back at it.
  expect((await pictures(ui)).some(one => one.props.alt === 'AXIOM (content)')).toBe(true)
  expect((await drawn(ui, 'codeur')).still.includes('data-look="-1"')).toBe(true)

  // A defect sends the work back: the baton travels the other way.
  await start($, '3/4 Testeur : favoris')
  expect(await line(ui)).toBe('VULKAN ▸ AEGIS : UNITÉ DÉPLOYÉE. PATCH TRANSMIS, À TOI LE CONTRÔLE.')
  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('AEGIS ▸ VULKAN : UNITÉ DÉPLOYÉE. RAPPORT TRANSMIS, À TOI L\'EXÉCUTION.')
  expect((await drawn(ui, 'testeur')).still.includes('scale(-1 1)')).toBe(true)
  await ui.unmount()

  const words = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(Boolean(await words.find({ type: 'Text', text: /^AEGIS ▸ VULKAN : UNITÉ DÉPLOYÉE/ }))).toBe(true)
  await words.unmount()
})

test('le témoin vient de l’unité lancée avant sur la même fonction, même au tour suivant', async ($: any, on: any) => {
  engine(on)
  on('turn.complete', () => ({ text: '' }) as any)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  // A unit deployed first received nothing: no relay is claimed.
  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('VULKAN : UNITÉ DÉPLOYÉE DANS SON PANNEAU.')
  for (const role of ROLES) expect((await drawn(ui, role)).still.includes('class="pu"')).toBe(false)

  // The next turn starts the next unit: the baton still comes from the one before.
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  await $.prompt.submit({ text: 'La suite.' } as any)
  await start($, '3/4 Testeur :  Favoris ')
  expect(await line(ui)).toBe('VULKAN ▸ AEGIS : UNITÉ DÉPLOYÉE. PATCH TRANSMIS, À TOI LE CONTRÔLE.')
  expect((await drawn(ui, 'codeur')).still.includes('class="pu"')).toBe(true)

  // Another job is another relay, and the first one keeps its own baton meanwhile.
  await start($, '4/4 Relecteur : panier')
  expect(await line(ui)).toBe('NULL-X : UNITÉ DÉPLOYÉE DANS SON PANNEAU.')
  for (const role of ROLES) expect((await drawn(ui, role)).still.includes('class="pu"')).toBe(false)
  await start($, '4/4 Relecteur : favoris')
  expect(await line(ui)).toBe('AEGIS ▸ NULL-X : UNITÉ DÉPLOYÉE. RAPPORT TRANSMIS, À TOI L\'AUDIT.')

  // Only the latest relays are remembered: an old one starts afresh.
  for (let job = 0; job < 8; job++) await start($, `1/4 Planificateur : chantier ${job}`)
  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('VULKAN : UNITÉ DÉPLOYÉE DANS SON PANNEAU.')
  await start($, '2/4 Codeur : chantier 7')
  expect(await line(ui)).toBe('AXIOM ▸ VULKAN : UNITÉ DÉPLOYÉE. PLAN TRANSMIS, À TOI L\'EXÉCUTION.')
  await ui.unmount()
})

test('un lancement refusé ou raté ne déploie personne', async ($: any, on: any) => {
  let answer: unknown = { deny: 'refusé' }
  engine(on, () => answer)
  on('turn.complete', () => ({ text: '' }) as any)
  const end = () => $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('VULKAN : DÉPLOIEMENT ANNULÉ.')
  for (const role of ROLES) expect((await drawn(ui, role)).still.includes('class="pu"')).toBe(false)
  expect((await pictures(ui)).some(one => one.props.alt === 'VULKAN (dort)')).toBe(true)
  await end()
  expect(await line(ui)).toBe('AXIOM : TRAJECTOIRE VERROUILLÉE. PRÊT POUR EXÉCUTION.')

  // A unit already deployed keeps the baton when the next start fails.
  answer = { result: {} }
  await start($, '1/4 Planificateur : favoris')
  answer = { result: 'panne', isError: true }
  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('VULKAN : DÉPLOIEMENT ANNULÉ.')
  await end()
  expect(await line(ui)).toBe('AXIOM : UNITÉ ACTIVE DANS SON PANNEAU.')

  // And the relay goes on from that unit once the start succeeds.
  answer = { result: {} }
  await start($, '2/4 Codeur : favoris')
  expect(await line(ui)).toBe('AXIOM ▸ VULKAN : UNITÉ DÉPLOYÉE. PLAN TRANSMIS, À TOI L\'EXÉCUTION.')

  // A start that fails takes no room: the oldest relay is still remembered.
  for (let job = 0; job < 7; job++) await start($, `1/4 Planificateur : chantier ${job}`)
  answer = { deny: 'refusé' }
  await start($, '1/4 Planificateur : chantier 7')
  answer = { result: {} }
  await start($, '3/4 Testeur : favoris')
  expect(await line(ui)).toBe('VULKAN ▸ AEGIS : UNITÉ DÉPLOYÉE. PATCH TRANSMIS, À TOI LE CONTRÔLE.')
  await ui.unmount()
})

test('une scène gardée par une ancienne version repart du repos', async ($: any, on: any) => {
  engine(on)
  // What version 0.6.0 wrote stays through the reload: no sender, no nod, under the old tag.
  const old = { shape: 'scene-1', value: { role: 'codeur', mood: 'travaille', line: 'ANCIENNE LIGNE' } }
  on('state.get', (_: any, e: any, next: any) => (e.key === 'scene' ? { value: { value: old, version: 3 } } : next(e)))
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await line(ui)).toBe('QUATRE UNITÉS EN LIGNE.')
  await ui.unmount()
})

test('le poste : seules les unités au travail bougent', async ($: any, on: any) => {
  engine(on)
  await $.command.run({ command: 'poste', args: '' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const seen = await pictures(pane)
  const busy = seen.find(one => /\(travaille\)/.test(one.props.alt))
  const idle = seen.find(one => /\(dort\)/.test(one.props.alt))
  expect(busy?.props.source.includes('<g class="av"><animate ')).toBe(true)
  expect(idle !== undefined && !idle.props.source.includes('animation') && !idle.props.source.includes('<animate')).toBe(true)
  await pane.unmount()
})
