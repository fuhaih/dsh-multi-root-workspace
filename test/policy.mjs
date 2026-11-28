import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const { WorkspaceState, pathKey } = await import('../workspace-state.js');
const { augmentPolicy } = await import('../operations.js');

const root = mkdtempSync(join(tmpdir(), 'mr-aug-'));
const primary = join(root, 'primary');
const extra = join(root, 'extra');
for (const dir of [primary, extra]) mkdirSync(dir, { recursive: true });
const failures = [];
const check = (name, fn) => { try { fn(); } catch (e) { failures.push(name + ': ' + e.message); } };

const state = new WorkspaceState(join(root, 's', 'w.json'));
state.commit(state.prepare(primary, [extra], 0));
const grants = { ensured: [], ensure(p, r) { this.ensured.push([p, r]); } };

check('workspace-write gains the extra root', () => {
  const out = augmentPolicy({ mode: 'workspace-write', workspaceRoot: primary }, { state, grants });
  assert.deepEqual(out.additionalWritableRoots, [extra]);
  assert.equal(grants.ensured.length, 1);
});
check('existing extra roots are preserved', () => {
  const out = augmentPolicy({ mode: 'workspace-write', workspaceRoot: primary, additionalWritableRoots: ['X'] }, { state, grants });
  assert.deepEqual(out.additionalWritableRoots, ['X', extra]);
});
check('read-only is untouched and grants nothing', () => {
  const before = grants.ensured.length;
  const policy = { mode: 'read-only', workspaceRoot: primary };
  assert.equal(augmentPolicy(policy, { state, grants }), policy);
  assert.equal(grants.ensured.length, before);
});
check('danger-full-access is untouched', () => {
  const policy = { mode: 'danger-full-access', workspaceRoot: primary };
  assert.equal(augmentPolicy(policy, { state, grants }), policy);
});
check('unknown workspace passes through', () => {
  const policy = { mode: 'workspace-write', workspaceRoot: join(root, 'other') };
  assert.equal(augmentPolicy(policy, { state, grants }), policy);
});
check('a workspace mid-change is refused', () => {
  assert.throws(() => augmentPolicy({ mode: 'workspace-write', workspaceRoot: primary }, { state, grants, isChanging: () => true }), /更新/);
});
rmSync(root, { recursive: true, force: true });
console.log(JSON.stringify({ checks: 6, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
