// Runs scripts/floor-guard.mjs against throwaway git repos: each case commits a CONSTRAINTS.md,
// edits it, and checks what the guard reports. Run with: node --test scripts/
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const GUARD = new URL('./floor-guard.mjs', import.meta.url).pathname;

const BASE = `# Constraints

## Floor (siempre, en cada diff)

- Sin supresiones nuevas: ver la lista de CONSTRAINTS.md.
- Sin secretos en el código ni en el historial.

## Enforced with numbers

| Dimensión | Regla | Comprobado con | Cuándo | Por qué este número |
| --- | --- | --- | --- | --- |
| Cobertura de líneas cambiadas | ≥ 80 % de las líneas nuevas o cambiadas | changed-coverage | CI | El mismo 80 % |
| Secretos | 0 hallazgos | gitleaks | CI | Un secreto no se deshace |

## Measured, not yet enforced

| Métrica | Hoy | Dirección | Comando |
| --- | --- | --- | --- |
| Cobertura de líneas de web | 99.1 % | must not fall (tolerancia 0.5 %) | vitest |
| Hallazgos de Semgrep por debajo de alta | 6: 5 de configuración y 1 en un test | must not grow | semgrep |
| Vulnerabilidades altas en desarrollo | 8 (\`js-yaml\` y \`vite\`) | must not grow | pnpm audit |

## Sin cubrir

- **Dependencias de la api (Gradle).** pnpm audit solo ve npm. Para cubrirlas: activar Dependabot.
- **Rendimiento y accesibilidad.** Necesitan una URL.

## Exceptions

| ID | Regla | Ruta | Motivo | Responsable | Caduca |
| --- | --- | --- | --- | --- | --- |
`;

function guard(edit) {
  const dir = mkdtempSync(join(tmpdir(), 'floor-guard-'));
  try {
    const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'Test');
    writeFileSync(join(dir, 'CONSTRAINTS.md'), BASE);
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    writeFileSync(join(dir, 'CONSTRAINTS.md'), edit(BASE));
    const run = spawnSync('node', [GUARD, '--base', 'main'], { cwd: dir, encoding: 'utf8' });
    return { status: run.status, output: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const replace = (from, to) => (text) => {
  assert.equal(text.split(from).length, 2, `expected one "${from}"`);
  return text.replace(from, to);
};
const removeLine = (start) => (text) =>
  text
    .split('\n')
    .filter((line) => !line.startsWith(start))
    .join('\n');

const lowersTheBar = [
  ['a rule threshold goes down', replace('≥ 80 %', '≥ 70 %'), 'threshold-loosened'],
  ['a rule row is removed', removeLine('| Secretos |'), 'rule-removed'],
  ['a floor bullet is removed', removeLine('- Sin secretos'), 'rule-removed'],
  ['a "must not fall" value goes down', replace('| 99.1 % |', '| 90 % |'), 'threshold-loosened'],
  ['a "must not grow" value goes up', replace('| 6: 5 de', '| 9: 5 de'), 'threshold-loosened'],
  [
    'a measured value is removed',
    replace('| 6: 5 de configuración y 1 en un test |', '| pendiente |'),
    'threshold-removed',
  ],
  [
    'a measured direction changes',
    replace('| 99.1 % | must not fall', '| 99.1 % | must not grow'),
    'threshold-changed',
  ],
  [
    'a new exception is added',
    (t) => t + '| W1 | no-console | scripts/** | CLI output | @me | 2027-01-29 |\n',
    'new-exception',
  ],
];

for (const [name, edit, rule] of lowersTheBar) {
  test(`flags when ${name}`, () => {
    const { status, output } = guard(edit);
    assert.equal(status, 1, output);
    assert.match(output, new RegExp(`\\[${rule}\\]`));
  });
}

const raisesTheBar = [
  ['a rule threshold goes up', replace('≥ 80 %', '≥ 85 %')],
  ['a "must not fall" value goes up', replace('| 99.1 % |', '| 99.5 % |')],
  ['a "must not grow" value goes down', replace('| 6: 5 de', '| 3: 5 de')],
  // PR #80: the value went down and the cell gained a date and a PR number.
  [
    'a "must not grow" value goes down with new text around it',
    replace(
      '| 8 (`js-yaml` y `vite`) |',
      '| 0, tras el PR #78 y la subida de vite. Medido el 2026-10-29 |',
    ),
  ],
];

for (const [name, edit] of raisesTheBar) {
  test(`stays clean when ${name}`, () => {
    const { status, output } = guard(edit);
    assert.equal(status, 0, output);
    assert.match(output, /floor-guard: clean/);
  });
}

// PR #77: a gap that got covered. Removing it is worth a look, but it does not lower the bar.
test('only notes a gap removed from "Sin cubrir"', () => {
  const { status, output } = guard(removeLine('- **Dependencias de la api (Gradle).**'));
  assert.equal(status, 0, output);
  assert.match(output, /\[gap-removed\]/);
  assert.doesNotMatch(output, /\[rule-removed\]/);
});

// Runs the guard on a tree of files: `base` is committed, then `edit` overwrites or adds files
// (null deletes one). CONSTRAINTS.md is BASE unless a case sets it.
function guardTree(base, edit) {
  const dir = mkdtempSync(join(tmpdir(), 'floor-guard-'));
  const write = (files) => {
    for (const [path, content] of Object.entries(files)) {
      const target = join(dir, path);
      if (content === null) rmSync(target);
      else {
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, content);
      }
    }
  };
  try {
    const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'Test');
    write({ 'CONSTRAINTS.md': BASE, ...base });
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    write(edit);
    const run = spawnSync('node', [GUARD, '--base', 'main'], { cwd: dir, encoding: 'utf8' });
    return { status: run.status, output: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const TEST_FILE = 'web/src/stop.test.tsx';
const NIGHT = "expect(within(lines).getByText('Nocturno')).toBeInTheDocument();";
const CIBELES = "expect(within(lines).getByText('Cibeles')).toBeInTheDocument();";
const PARAMETRIZED = `it.each(['desktop', 'mobile'])('shows the lines on %s', async (layout) => {
      ${CIBELES}
      ${NIGHT}
    },
  );
`;
const SINGLE = `it('shows the lines', async () => {
    ${CIBELES}
    ${NIGHT}
  });
`;

// PR #141: an it.each over two layouts became one test with the same assertions, reindented.
test('stays clean when an assertion only moves within its test file', () => {
  const { status, output } = guardTree({ [TEST_FILE]: PARAMETRIZED }, { [TEST_FILE]: SINGLE });
  assert.equal(status, 0, output);
  assert.match(output, /floor-guard: clean/);
});

test('flags an assertion removed while another one moves', () => {
  const { status, output } = guardTree(
    { [TEST_FILE]: PARAMETRIZED },
    { [TEST_FILE]: SINGLE.replace(`    ${NIGHT}\n`, '') },
  );
  assert.equal(status, 1, output);
  assert.match(output, /\[assertion-removed\] web\/src\/stop\.test\.tsx: expect\(within\(lines\)\.getByText\('Nocturno'\)\)/);
  assert.doesNotMatch(output, /Cibeles/);
});

test('flags an assertion that moves to another file', () => {
  const { status, output } = guardTree(
    { [TEST_FILE]: PARAMETRIZED },
    { [TEST_FILE]: `it('shows the lines', () => {});\n`, 'web/src/other.test.tsx': SINGLE },
  );
  assert.equal(status, 1, output);
  assert.match(output, /\[assertion-removed\]/);
});

test('flags an assertion kept once where it was written twice', () => {
  const { status, output } = guardTree(
    { [TEST_FILE]: `${NIGHT}\n${NIGHT}\n` },
    { [TEST_FILE]: `  ${NIGHT}\n` },
  );
  assert.equal(status, 1, output);
  assert.match(output, /\[assertion-removed\]/);
});

// PR #141: the first line of a multi-line assertion is a bare `expect(`, which says nothing of
// what it checks, so another multi-line assertion added to the file does not make up for it.
test('flags a removed multi-line assertion though another one is added', () => {
  const removed = "expect(\n  await screen.findByRole('heading', { name: 'Parada no encontrada' }),\n).toBeInTheDocument();\n";
  const added = "it('lists', async () => {\n  expect(\n    await screen.findByRole('region', { name: 'Paradas cercanas' }),\n  ).toBeVisible();\n});\n";
  const { status, output } = guardTree({ [TEST_FILE]: removed }, { [TEST_FILE]: added });
  assert.equal(status, 1, output);
  assert.match(output, /\[assertion-removed\] web\/src\/stop\.test\.tsx: expect\(/);
});

// An approved exception: an E row with its six cells filled and an expiry date not yet past. It
// may be added, and it covers an assertion removed from a file its path names, if it quotes it.
const ROW = (cells) => `| ${cells.join(' | ')} |\n`;
const exceptionRow = ({ rule = NIGHT, path = TEST_FILE, expires = '2999-12-31', owner = 'Jorge' } = {}) =>
  ROW(['E9', rule, path, 'The spec removes this behaviour', owner, expires]);
const withException = (row) => ({ 'CONSTRAINTS.md': BASE + row });
const removeNight = { [TEST_FILE]: `${CIBELES}\n` };
const NIGHT_TEST = { [TEST_FILE]: `${CIBELES}\n${NIGHT}\n` };

test('accepts a new approved exception that has not expired', () => {
  const { status, output } = guardTree({}, withException(exceptionRow()));
  assert.equal(status, 0, output);
});

test('accepts an assertion removed under an approved exception that quotes it', () => {
  const { status, output } = guardTree(NIGHT_TEST, {
    ...removeNight,
    ...withException(exceptionRow()),
  });
  assert.equal(status, 0, output);
  assert.match(output, /floor-guard: clean/);
});

const notApproved = [
  ['has expired', { expires: '2000-01-01' }],
  ['has an empty cell', { owner: '' }],
  ['names another file', { path: 'web/src/other.test.tsx' }],
  ['does not quote the assertion', { rule: 'Some lines of the stop test' }],
];

for (const [name, cells] of notApproved) {
  test(`flags an assertion removed under an exception that ${name}`, () => {
    const { status, output } = guardTree(NIGHT_TEST, {
      ...removeNight,
      ...withException(exceptionRow(cells)),
    });
    assert.equal(status, 1, output);
    assert.match(output, /\[assertion-removed\]/);
  });
}

test('flags a new exception that has expired', () => {
  const { status, output } = guardTree({}, withException(exceptionRow({ expires: '2000-01-01' })));
  assert.equal(status, 1, output);
  assert.match(output, /\[new-exception\]/);
});

// A test file deleted with the behaviour it covered: an approved exception that names it covers it.
const deleteTest = { [TEST_FILE]: null };

test('accepts a test file deleted under an approved exception that names it', () => {
  const { status, output } = guardTree(NIGHT_TEST, {
    ...deleteTest,
    ...withException(exceptionRow({ rule: 'The popup and its test go away' })),
  });
  assert.equal(status, 0, output);
  assert.match(output, /floor-guard: clean/);
});

const notCoveringDeletion = [
  ['without an exception', {}],
  ['under an exception that has expired', withException(exceptionRow({ expires: '2000-01-01' }))],
  ['under an exception that names another file', withException(exceptionRow({ path: 'web/src/other.test.tsx' }))],
];

for (const [name, constraints] of notCoveringDeletion) {
  test(`flags a test file deleted ${name}`, () => {
    const { status, output } = guardTree(NIGHT_TEST, { ...deleteTest, ...constraints });
    assert.equal(status, 1, output);
    assert.match(output, /\[test-deleted\] web\/src\/stop\.test\.tsx: file deleted/);
  });
}
