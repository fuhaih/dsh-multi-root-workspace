/**
 * End-to-end checks for the Host operation layer: real directories, real
 * Windows ACL grants, no Cordis runtime.
 */
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const resources = process.env.DSH_RESOURCES_DIR;
const acl = await import(pathToFileURL(join(resources, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh-sandbox-windows-acl', 'lib', 'index.js')).href);
const { WorkspaceState, GrantSet, pathKey } = await import('../workspace-state.js');
const { operations } = await import('../operations.js');

const root = mkdtempSync(join(tmpdir(), 'mr-ops-'));
const primary = join(root, 'primary');
const extra = join(root, 'extra');
const second = join(root, 'second');
for (const dir of [primary, extra, second]) mkdirSync(dir, { recursive: true });

const failures = [];
const check = async (name, fn) => {
  try { await fn(); } catch (error) { failures.push(`${name}: ${error.message}`); }
};

const state = new WorkspaceState(join(root, 'state', 'workspaces-v2.json'));
const grants = new GrantSet(acl);
const created = [];
const workspaces = {
  list: () => created,
  resolveByPath: async path => created.find(w => pathKey(w.path) === pathKey(path)),
  create: async path => {
    const workspace = { id: `w${created.length + 1}`, path, title: 'x', sessionIds: [] };
    created.push(workspace);
    return workspace;
  },
};
const ops = operations({ state, grants, workspaces });

const hasSidAce = dir => acl.workspaceWriteSid(primary) && execFileSync('icacls', [dir], { encoding: 'utf8' }).includes(acl.workspaceWriteSid(primary));

try {
  await check('create stores workspace and grants the extra root', async () => {
    const result = await ops.create({ paths: [primary, extra] });
    assert.equal(result.workspaceId, 'w1');
    assert.deepEqual(result.roots.map(pathKey), [pathKey(extra)]);
    // Grants materialize on the first sandboxed call (policy resolution).
    grants.ensure(primary, result.roots);
    assert.ok(hasSidAce(extra), 'extra directory carries the workspace SID ACE');
  });

  await check('policy-facing read returns the persisted set', async () => {
    const record = ops.get({ primary });
    assert.deepEqual(record.roots.map(pathKey), [pathKey(extra)]);
    assert.equal(record.revision, 1);
  });

  await check('create on an existing workspace keeps previous extras', async () => {
    const result = await ops.create({ paths: [primary, second] });
    assert.deepEqual(result.roots.map(pathKey).sort(), [pathKey(extra), pathKey(second)].sort());
  });

  await check('save adds a root and persists revision', async () => {
    const result = await ops.save({ primary, roots: [extra, second], revision: 2 });
    assert.equal(result.revision, 3);
    grants.ensure(primary, result.roots);
    assert.ok(hasSidAce(second));
  });

  await check('save rejects a stale revision', async () => {
    await assert.rejects(() => ops.save({ primary, roots: [extra], revision: 1 }), /更新/);
  });

  await check('save removing a root revokes its ACE', async () => {
    await ops.save({ primary, roots: [extra], revision: 3 });
    assert.equal(hasSidAce(second), false, 'second loses the ACE');
    grants.ensure(primary, [extra]);
    assert.ok(hasSidAce(extra), 'remaining extra keeps its ACE');
  });

  await check('browse lists only directories', () => {
    const listing = ops.browse({ path: root });
    const names = listing.entries.map(entry => entry.name).sort();
    assert.deepEqual(names, ['extra', 'primary', 'second', 'state']);
    assert.equal(listing.path, root);
  });

  await check('browse rejects a file path', () => {
    assert.throws(() => ops.browse({ path: join(root, 'state', 'workspaces-v2.json') }));
  });

  await check('create refuses overlapping roots', async () => {
    const nested = join(primary, 'inside');
    mkdirSync(nested, { recursive: true });
    await assert.rejects(() => ops.create({ paths: [primary, nested] }), /重叠/);
  });

  await check('removing a root is refused while the workspace is busy', async () => {
    const busyList = [{ id: 'w1', path: primary, title: 'x', sessionIds: ['s1'], activity: async () => 1 }];
    const live = operations({
      state,
      grants,
      workspaces: { ...workspaces, list: () => busyList },
    });
    const record = state.get(primary);
    await assert.rejects(() => live.save({ primary, roots: [], revision: record.revision }), /运行/);
  });
} finally {
  try { grants.dispose(); } catch { /* reported by the test result */ }
  try { rmSync(root, { recursive: true, force: true, maxRetries: 3 }); } catch { /* grant residue can block removal; the OS temp cleaner reclaims it */ }
}

console.log(JSON.stringify({ checks: 10, failures }, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
