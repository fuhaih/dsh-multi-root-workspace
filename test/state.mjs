/** Persistence and validation checks for the per-workspace directory set. */
import { mkdtempSync, mkdirSync, realpathSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';

const { WorkspaceState, validateRoots, pathKey } = await import('../workspace-state.js');

const root = mkdtempSync(join(tmpdir(), 'mr-state-'));
const failures = [];
const check = (name, fn) => {
  try { fn(); } catch (error) { failures.push(`${name}: ${error.message}`); }
};

try {
  const primary = join(root, 'primary');
  const extra = join(root, 'extra');
  const nested = join(primary, 'nested');
  const extra2 = join(root, 'extra2');
  for (const dir of [primary, extra, nested, extra2]) mkdirSync(dir, { recursive: true });

  check('rejects relative path', () => assert.throws(() => validateRoots('relative', [])));
  check('rejects missing directory', () => assert.throws(() => validateRoots(join(root, 'nope'), [])));
  check('rejects a child of the primary', () => assert.throws(() => validateRoots(primary, [nested])));
  check('rejects the primary itself', () => assert.throws(() => validateRoots(primary, [primary])));
  check('deduplicates repeated roots', () => {
    const value = validateRoots(primary, [extra, extra]);
    assert.equal(value.roots.length, 1);
  });

  const file = join(root, 'state', 'workspaces-v2.json');
  const state = new WorkspaceState(file);
  const first = state.prepare(primary, [extra], 0);
  state.commit(first);
  check('persists the record under a case-insensitive key', () => {
    const onDisk = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(onDisk.revision, 1);
    assert.ok(onDisk.workspaces[pathKey(primary)]);
  });
  check('reads back canonical primary and roots', () => {
    const record = state.get(primary);
    assert.equal(record.revision, 1);
    assert.deepEqual(record.roots, [realpathSync.native(extra)]);
  });
  check('rejects a stale revision', () => assert.throws(() => state.prepare(primary, [extra2], 0), /更新/));
  check('accepts the current revision', () => {
    const next = state.prepare(primary, [extra2], 1);
    state.commit(next);
    assert.deepEqual(state.get(primary).roots, [realpathSync.native(extra2)]);
  });
  check('accepts sibling roots', () => {
    const next = state.prepare(primary, [extra, extra2], 2);
    state.commit(next);
    assert.equal(state.get(primary).roots.length, 2);
  });
  check('rejects nested extra roots', () => {
    const inner = join(extra, 'inner');
    mkdirSync(inner, { recursive: true });
    assert.throws(() => state.prepare(primary, [extra, inner], 3), /互相包含/);
  });
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log(JSON.stringify({ checks: 10, failures }, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
