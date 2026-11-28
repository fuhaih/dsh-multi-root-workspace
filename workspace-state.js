import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';

export const pathKey = path => process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path);
export function inside(child, root) {
  const rel = relative(pathKey(root), pathKey(child));
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}
export function physicalDirectory(path) {
  if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0')) throw new Error('目录必须是存在的绝对路径');
  const physical = realpathSync.native(path);
  if (!statSync(physical).isDirectory()) throw new Error(`不是目录：${path}`);
  if (pathKey(physical) !== pathKey(path)) throw new Error(`请选择实际目录，而不是符号链接或目录联接：${physical}`);
  return physical;
}
export function validateRoots(primary, roots) {
  primary = physicalDirectory(primary);
  if (!Array.isArray(roots) || roots.length > 32) throw new Error('最多添加 32 个附加目录');
  const unique = [];
  for (const raw of roots) {
    const dir = physicalDirectory(raw);
    if (unique.some(other => pathKey(other) === pathKey(dir))) continue;
    if (inside(dir, primary) || inside(primary, dir)) throw new Error(`附加目录不能与主目录包含或重叠：${dir}`);
    if (unique.some(other => inside(dir, other) || inside(other, dir))) throw new Error(`附加目录不能互相包含：${dir}`);
    unique.push(dir);
  }
  return { primary, roots: unique };
}
export class WorkspaceState {
  constructor(file) {
    this.file = file;
    mkdirSync(dirname(file), { recursive: true });
    this.current = this.read();
  }
  read() {
    if (!existsSync(this.file)) return { version: 2, revision: 0, workspaces: {} };
    const value = JSON.parse(readFileSync(this.file, 'utf8'));
    if (value.version !== 2 || !Number.isSafeInteger(value.revision) || !value.workspaces || typeof value.workspaces !== 'object') throw new Error('多目录配置文件格式无效，未授予任何新权限');
    return value;
  }
  refresh() { this.current = this.read(); return this.current; }
  get(primary) {
    const state = this.refresh();
    const record = state.workspaces[pathKey(primary)];
    return { primary: record?.primary ?? primary, roots: [...(record?.roots ?? [])], revision: state.revision };
  }
  /** Caller serializes this operation with the profile-private file lock. */
  prepare(primary, roots, revision) {
    const state = this.refresh();
    if (state.revision !== revision) throw new Error('目录清单已被其他窗口更新，请重新载入后再保存');
    const valid = validateRoots(primary, roots);
    const next = { ...state, revision: state.revision + 1, workspaces: { ...state.workspaces, [pathKey(valid.primary)]: valid } };
    return next;
  }
  commit(next) {
    const tmp = `${this.file}.${randomUUID()}.tmp`;
    writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    renameSync(tmp, this.file);
    this.current = next;
  }
}

/**
 * Each grant owns one disjoint directory, and is revoked with dispose().
 * A new process-lifetime capability is NOT the native persistent workspace SID:
 * stale crash residues cannot grant permissions to a newly started runner.
 */
export class GrantSet {
  constructor(acl) { this.acl = acl; this.entries = new Map(); }
  /**
   * Extras only: the primary directory's ACE belongs to the shipped provider
   * and must never be revoked by this plugin.
   */
  ensure(primary, roots) {
    const key = pathKey(primary);
    let entry = this.entries.get(key);
    if (!entry) {
      entry = { sid: this.acl.workspaceWriteSid(primary), grants: new Map(), blocked: null };
      this.entries.set(key, entry);
    }
    if (entry.blocked) throw new Error(entry.blocked);
    const allowed = new Map(roots.map(dir => [pathKey(dir), dir]));
    for (const [dirKey, grant] of entry.grants) {
      if (allowed.has(dirKey)) continue;
      try { grant.dispose(); entry.grants.delete(dirKey); }
      catch (error) {
        entry.blocked = '撤销附加目录授权失败，已停止该工作区的受限执行：' + error.message;
        throw new Error(entry.blocked);
      }
    }
    for (const [dirKey, dir] of allowed) {
      if (entry.grants.has(dirKey)) continue;
      physicalDirectory(dir);
      const grant = this.acl.AclWriteGrant.create(entry.sid);
      entry.grants.set(dirKey, grant);
      try { grant.add(dir, false); }
      catch (error) {
        entry.grants.delete(dirKey);
        try { grant.dispose(); } catch { /* reported by the thrown error */ }
        throw new Error('未授予完整权限：' + error.message);
      }
    }
    return entry.sid;
  }
  /**
   * Revoke the ACE of every directory that left the set — including one this
   * process never granted (a crashed session leaves its ACE behind, and the
   * grant object that owned it is gone). A cheap no-op when the exact ACE is
   * already absent.
   */
  revokeRemoved(primary, previousRoots, nextRoots) {
    const key = pathKey(primary);
    let entry = this.entries.get(key);
    if (entry?.blocked) throw new Error(entry.blocked);
    if (!entry) {
      entry = { sid: this.acl.workspaceWriteSid(primary), grants: new Map(), blocked: null };
      this.entries.set(key, entry);
    }
    const keep = new Set((nextRoots ?? []).map(pathKey));
    const gone = [...new Set([...(previousRoots ?? []), ...entry.grants.keys()])]
      .filter(dir => !keep.has(pathKey(dir)));
    for (const dir of gone) {
      const owned = entry.grants.get(pathKey(dir));
      try {
        if (owned) { owned.dispose(); entry.grants.delete(pathKey(dir)); continue; }
        const orphan = this.acl.AclWriteGrant.create(entry.sid);
        try { orphan.add(physicalDirectory(dir), false); } catch { continue; }
        orphan.dispose();
      } catch (error) {
        entry.blocked = '撤销附加目录授权失败：' + error.message;
        throw new Error(entry.blocked);
      }
    }
  }
  dispose() {
    const failures = [];
    for (const entry of this.entries.values()) for (const grant of entry.grants.values()) {
      try { grant.dispose(); } catch (error) { failures.push(error.message); }
    }
    this.entries.clear();
    if (failures.length) throw new Error('部分授权未撤销：' + failures.join('; '));
  }
}
