import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'iron-core',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 }, view: {},
  },
} as const

const engine = (on: any, ran: unknown = { result: {} }) => {
  on('command.register', () => ({ value: { command: 'iron-core' } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('tool.call', () => (typeof ran === 'function' ? ran() : ran))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
}
// The dialogue is a picture: its words are its alt.
const spoken = async (ui: any, words: RegExp) =>
  (await ui.findAll({ type: 'Svg' })).some((one: any) => words.test(one.props.alt))
const says = async ($: any, words: RegExp) => {
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const found = (await spoken(ui, words)) || (await ui.find({ type: 'Text', text: words }))
  await ui.unmount()
  return Boolean(found)
}

test('quatre compagnons au repos sur ordinateur', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  for (const key of ['planificateur', 'codeur', 'testeur', 'relecteur']) {
    expect(await ui.find({ type: 'Button', key })).toBeDefined()
  }
  expect(await spoken(ui, /QUATRE UNITÉS/)).toBe(true)
  await ui.unmount()
})

test('chaque surface dessine sans erreur', async ($, on) => {
  engine(on)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const seen = surface === 'desktop' ? await spoken(ui, /QUATRE UNITÉS/) : await ui.find({ type: 'Text', text: /QUATRE UNITÉS/ })
    expect(Boolean(seen)).toBe(true)
    await ui.unmount()
  }
})

test('le bon compagnon suit l’outil', async ($, on) => {
  engine(on)
  await $.tool.call({ tool: 'Edit', file_path: '/a', old_string: 'a', new_string: 'b' })
  expect(await says($, /NULL-X : ISOLATION/)).toBe(true)
  await $.tool.call({ tool: 'Write', file_path: '/a', content: 'b' })
  expect(await says($, /VULKAN : ALLOCATION/)).toBe(true)
  await $.tool.call({ tool: 'Bash', command: 'node run.mjs --check' })
  expect(await says($, /AEGIS : SCAN/)).toBe(true)
  await $.tool.call({ tool: 'Bash', command: 'git diff --stat' })
  expect(await says($, /NULL-X : ISOLATION/)).toBe(true)
  await $.tool.call({ tool: 'Bash', command: 'ls -la' })
  expect(await says($, /AXIOM : CALCUL/)).toBe(true)
})

test('le résultat de l’outil passe intact, même en échec', async ($, on) => {
  engine(on, { result: 'rouge', isError: true })
  const ran: any = await $.tool.call({ tool: 'Bash', command: 'npm test' })
  expect(ran.result).toBe('rouge')
  expect(await says($, /AEGIS : ALERTE CRITIQUE/)).toBe(true)
})

test('une panne d’affichage ne bloque jamais l’outil', async ($, on) => {
  engine(on, { result: 'ok' })
  on('state.set', () => { throw new Error('panne') })
  const ran: any = await $.tool.call({ tool: 'Edit', file_path: '/a', old_string: 'a', new_string: 'b' })
  expect(ran.result).toBe('ok')
})

test('un clic fait parler le compagnon', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'testeur' })
  expect(await spoken(ui, /^AEGIS : SENTINELLE/)).toBe(true)
  await ui.unmount()
})

test('le relais /iron-core-relais montre l’agent lancé, même après la fin du tour', async ($, on) => {
  engine(on)
  on('turn.complete', () => ({ text: '' }) as any)
  await $.tool.call({ tool: 'mcp__ccd_session__start_session', title: '3/4 Testeur : favoris' } as any)
  expect(await says($, /AEGIS : UNITÉ DÉPLOYÉE/)).toBe(true)
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  expect(await says($, /AEGIS : UNITÉ ACTIVE/)).toBe(true)
})

test('la session d’un agent garde son compagnon', async ($, on) => {
  engine(on)
  on('turn.complete', () => ({ text: '' }) as any)
  await $.prompt.submit({ text: 'Lis /x/iron-core-relais/roles/relecteur.md et suis-le.' } as any)
  expect(await says($, /NULL-X : ISOLATION/)).toBe(true)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(await says($, /NULL-X : ISOLATION/)).toBe(true)
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  expect(await says($, /NULL-X : PATCH/)).toBe(true)
})

test('fin de tour et attente', async ($, on) => {
  engine(on)
  on('turn.complete', () => ({ text: '' }) as any)
  on('session.state', (_: any, e: any) => ({ status: e.status }))
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' } as any)
  expect(await says($, /RÉPONSE REQUISE/)).toBe(true)
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  expect(await says($, /AXIOM : TRAJECTOIRE/)).toBe(true)
})

test('/iron-core masque puis réaffiche', async ($, on) => {
  engine(on)
  on('store.set', () => ({ value: undefined }) as any)
  on('ui.render', ($: any, e: any) => { const { Text } = $.ui.resolve(e); return <Text>moteur</Text> })
  await $.command.run({ command: 'iron-core', args: '' } as any)
  expect(await says($, /moteur/)).toBe(true)
  await $.command.run({ command: 'iron-core', args: '' } as any)
  expect(await says($, /QUATRE UNITÉS/)).toBe(true)
})

test('coût : 1000 actions qui changent de compagnon', async ($, on) => {
  engine(on)
  for (let i = 0; i < 500; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    await $.tool.call({ tool: 'Bash', command: 'npm test' })
  }
})

test('coût : 1000 actions sans le compagnon, pour comparer', async ($, on) => {
  engine(on)
  for (let i = 0; i < 1000; i++) await $.tool.call({ tool: 'Inconnu' } as any)
})

test('un contrôle raté reste signalé à la fin du tour', async ($, on) => {
  let isError = true
  engine(on, () => (isError ? { result: 'rouge', isError } : { result: 'vert' }))
  on('turn.complete', () => ({ text: '' }) as any)
  const end = () => $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'completed' } as any)
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await end()
  expect(await says($, /AEGIS : ALERTE CRITIQUE/)).toBe(true)
  isError = false
  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await end()
  expect(await says($, /AEGIS : INTÉGRITÉ CERTIFIÉE/)).toBe(true)
})

test('une commande allume la bonne unité', async ($, on) => {
  engine(on)
  const lit = { AXIOM: /AXIOM : CALCUL/, VULKAN: /VULKAN : ALLOCATION/, AEGIS: /AEGIS : SCAN/, 'NULL-X': /NULL-X : ISOLATION/ }
  const cases: [string, keyof typeof lit][] = [
    // A leading cd only says where: the command after it decides.
    ['cd /Users/dev/boutique && pnpm build', 'VULKAN'],
    ['cd "/Users/dev/ma boutique"; pnpm add zod', 'VULKAN'],
    ['cd app && ls -la', 'AXIOM'],
    ['cd app && git diff', 'NULL-X'],
    ['cd app', 'AXIOM'],
    // A commit message is prose, not a command.
    ['git commit -m "fix: tests du panier"', 'VULKAN'],
    ["cd app && git commit -am 'git log plus lisible'", 'VULKAN'],
    ['git commit -m "dit \\"test\\" deux fois"', 'VULKAN'],
    ['git commit -m "fix: panier" -m "ajoute des tests"', 'VULKAN'],
    ['git commit -m "fix: panier" && npm test', 'AEGIS'],
    // Checks, whatever their name.
    ['pnpm typecheck', 'AEGIS'],
    ['cd app && pnpm e2e', 'AEGIS'],
    ['cargo clippy --all-targets 2>&1 | tail -n 200', 'AEGIS'],
    ['uv run mypy src', 'AEGIS'],
    ['uv run ruff check .', 'AEGIS'],
    ['cat e2e/panier.ts', 'AXIOM'],
    ['pnpm --filter web typecheck', 'AEGIS'],
    ['.venv/bin/mypy src', 'AEGIS'],
    // The same words as a file, a search or a package are not a check.
    ['cat docs/typecheck.md', 'AXIOM'],
    ['grep -rn e2e src', 'AXIOM'],
    ['grep -rnE "ruff|mypy" pyproject.toml', 'AXIOM'],
    ['mkdir e2e', 'VULKAN'],
    ["cat > notes.md <<'EOF'\nlance les tests\nEOF", 'VULKAN'],
    ['uv add mypy', 'VULKAN'],
    // Only the commit loses its text, whatever the way it is given.
    ['git commit -m "fix" && grep -m "test" journal.txt', 'AEGIS'],
    ['git commit -m tests', 'VULKAN'],
    ["git commit -F - <<'EOF'\nfix: tests du panier\nEOF", 'VULKAN'],
    ["python3 - <<'E'\nprint('git log')\nE\nnpm test", 'AEGIS'],
    ["python3 - <<'E'\nprint('git log')\nE", 'VULKAN'],
    // Every leading cd goes, and the folder git works in is no hint.
    ['cd api && cd src && pnpm build', 'VULKAN'],
    ['cd mon\\ projet && pnpm build', 'VULKAN'],
    ['cd app\npnpm build', 'VULKAN'],
    ['git -C tests diff', 'NULL-X'],
    ['cd app && git ls-files | grep auth', 'AXIOM'],
    // Linters: alone, with arguments, by path or behind a launcher.
    ['eslint', 'AEGIS'],
    ['go vet ./...', 'AEGIS'],
    ['biome check', 'AEGIS'],
    ['cd app && eslint src --max-warnings 0', 'AEGIS'],
    ['node_modules/.bin/eslint .', 'AEGIS'],
    ['npx eslint .', 'AEGIS'],
    ['npx --yes @biomejs/biome check .', 'AEGIS'],
    ['pnpm exec biome check src', 'AEGIS'],
    ['pnpm --filter web eslint .', 'AEGIS'],
    ['make eslint', 'AEGIS'],
    ['turbo run eslint', 'AEGIS'],
    // Installing or querying the package, reading its name, formatting and building are not checks.
    ['pnpm add -D eslint', 'VULKAN'],
    ['pnpm -w add -D eslint', 'VULKAN'],
    ['npm i -D eslint', 'VULKAN'],
    ['pnpm up eslint', 'VULKAN'],
    ['npm ls eslint', 'VULKAN'],
    ['cat eslint.config.js', 'AXIOM'],
    ['grep -rn eslint package.json', 'AXIOM'],
    ['grep -rn "go vet" Makefile', 'AXIOM'],
    ['biome format --write .', 'VULKAN'],
    ['go build ./...', 'VULKAN'],
  ]
  for (const [command, unit] of cases) {
    // Another unit first, so that a command which lights nothing cannot pass.
    await $.tool.call(unit === 'NULL-X' ? { tool: 'Write', file_path: '/a', content: 'b' } : { tool: 'Edit', file_path: '/a', old_string: 'a', new_string: 'b' })
    await $.tool.call({ tool: 'Bash', command })
    expect([command, await says($, lit[unit])]).toEqual([command, true])
  }
})
