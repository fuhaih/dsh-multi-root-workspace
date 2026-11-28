/** Switching the primary directory creates a new workspace and carries the rest over. */
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';

const { WorkspaceState, pathKey } = await import('../workspace-state.js');
const { operations } = await import('../operations.js');

const root = mkdtempSync(join(tmpdir(), 'mr-promote-'));
const primary = join(root, 'primary');
const extra = join(root, 'extra');
const third = join(root, 'third');
for (const dir of [primary, extra, third]) mkdirSync(dir, { recursive: true });

const created = [];
const workspaces = {
  list: () => created,
  resolveByPath: async path => created.find(w => pathKey(w.path) === pathKey(path)),
  create: async path => {
    const existing = created.find(w => pathKey(w.path) === pathKey(path));
    if (existing) return existing;
    const workspace = { id: `w${created.length + 1}`, path, title: path, sessionIds: [] };
    created.push(workspace);
    return workspace;
  },
};
const state = new WorkspaceState(join(root, 'state', 'workspaces-v2.json'));
const ops = operations({ state, grants: null, workspaces });

const failures = [];
const check = async (name, fn) => { try { await fn(); } catch (error) { failures.push(`${name}: ${error.message}`); } };

try {
  await ops.create({ paths: [primary, extra, third] });

  await check('promote rejects an unknown target', async () => {
    await assert.rejects(() => ops.promote({ primary, target: join(root, 'nope'), revision: 1 }), /不存在|目录|ENOENT/);
  });

  await check('promote rejects a stale revision', async () => {
    await assert.rejects(() => ops.promote({ primary, target: extra, revision: 99 }), /更新/);
  });

  let promoted;
  await check('promote creates a new workspace at the target', async () => {
    promoted = await ops.promote({ primary, target: extra, revision: 1 });
    assert.equal(promoted.primary, extra);
    assert.ok(promoted.workspaceId, 'returns the new workspace id');
  });

  await check('the previous primary becomes an additional directory', async () => {
    const record = state.get(extra);
    assert.deepEqual(record.roots.map(pathKey).sort(), [pathKey(primary), pathKey(third)].sort());
  });

  await check('the old workspace keeps its own record', async () => {
    const record = state.get(primary);
    assert.deepEqual(record.roots.map(pathKey).sort(), [pathKey(extra), pathKey(third)].sort());
  });
} finally {
  try { rmSync(root, { recursive: true, force: true }); } catch { /* residue */ }
}

console.log(JSON.stringify({ checks: 5, failures }, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
