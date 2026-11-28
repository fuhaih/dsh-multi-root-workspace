import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const resources = process.env.DSH_RESOURCES_DIR;
const acl = await import(pathToFileURL(join(resources, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh-sandbox-windows-acl', 'lib', 'index.js')).href);
const { GrantSet } = await import('../workspace-state.js');

const root = mkdtempSync(join(tmpdir(), 'mr-orphan-'));
const primary = join(root, 'primary');
const orphanDir = join(root, 'orphan');
for (const d of [primary, orphanDir]) mkdirSync(d, { recursive: true });

const sid = acl.workspaceWriteSid(primary);
const hasAce = dir => execFileSync('icacls', [dir], { encoding: 'utf8' }).includes(sid);
const failures = [];
try {
  // Simulate a crashed session: an ACE with no in-memory grant object.
  const foreign = acl.AclWriteGrant.create(sid);
  foreign.add(orphanDir, true);
  assert.ok(hasAce(orphanDir), 'precondition: orphan ACE exists');
  const grants = new GrantSet(acl);
  grants.revokeRemoved(primary, [orphanDir], []);
  if (hasAce(orphanDir)) failures.push('orphaned ACE was not revoked');
  // A still-listed directory must keep its ACE.
  const kept = join(root, 'kept');
  mkdirSync(kept, { recursive: true });
  grants.ensure(primary, [kept]);
  grants.revokeRemoved(primary, [kept], [kept]);
  if (!hasAce(kept)) failures.push('kept directory lost its ACE');
  grants.dispose();
} catch (error) {
  failures.push('threw: ' + error.message);
} finally {
  try { rmSync(root, { recursive: true, force: true }); } catch { /* residue */ }
}
console.log(JSON.stringify({ checks: 2, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
