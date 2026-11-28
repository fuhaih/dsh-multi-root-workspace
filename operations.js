/**
 * Multi-root operations with explicit dependencies, so the same code path the
 * Remote service runs can be exercised without a Cordis runtime.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname, parse } from 'node:path';
import { homedir } from 'node:os';
import { pathKey, physicalDirectory, validateRoots } from './workspace-state.js';

/**
 * Policy hook: append the workspace's approved extra directories and
 * materialize their Windows grants before the confined process starts.
 * read-only and danger-full-access keep their meaning untouched.
 */
export function augmentPolicy(policy, { state, grants, isChanging }) {
  if (!policy || policy.mode !== 'workspace-write') return policy;
  if (isChanging?.(pathKey(policy.workspaceRoot))) throw new Error('目录授权正在更新，请稍后重试');
  const record = state.get(policy.workspaceRoot);
  if (!record.roots.length) return policy;
  const valid = validateRoots(policy.workspaceRoot, record.roots);
  // Grants materialize here: the shipped runner keeps its own workspace SID,
  // and each extra directory carries a revocable ACE for that same SID.
  if (grants) grants.ensure(valid.primary, valid.roots);
  const declared = Array.isArray(policy.additionalWritableRoots) ? policy.additionalWritableRoots : [];
  return { ...policy, additionalWritableRoots: [...new Set([...declared, ...valid.roots])] };
}

/**
 * Directory authority belongs to the signed-in user: a Remote call carrying a
 * non-owner principal (an Agent, a remote peer) may not change it. In-process
 * callers and owner calls have no principal and pass.
 */
export function ensureOwner(principal) {
  if (principal === undefined) return;
  const error = new Error('只有本机用户本人可以修改多目录配置与目录授权');
  error.code = 'multi-root/owner-only';
  throw error;
}

export function operations({ state, grants, workspaces, logger, withLock }) {
  const changing = new Set();
  let active = true;
  let queue = Promise.resolve();

  const checkActive = () => { if (!active) throw new Error('多目录插件正在卸载'); };

  const serialize = operation => {
    const result = queue.then(() => { checkActive(); return withLock ? withLock(operation) : operation(); });
    queue = result.catch(() => {});
    return result;
  };

  async function requireIdle(primary) {
    const workspace = workspaces?.list().find(w => pathKey(w.path) === pathKey(primary));
    for (const sessionId of workspace?.sessionIds ?? []) {
      const busy = workspace.activity ? await workspace.activity(sessionId) : 0;
      if (busy > 0) throw new Error('该工作区仍有会话在运行，请先停止它们，再移除目录');
    }
  }

  async function update(primary, roots, revision) {
    const key = pathKey(primary);
    changing.add(key);
    try {
      const next = state.prepare(primary, roots, revision);
      const desired = next.workspaces[key];
      const previous = state.get(primary).roots;
      const removed = previous.some(dir => !desired.roots.some(next => pathKey(next) === pathKey(dir)));
      if (removed) await requireIdle(primary);
      checkActive();
      grants?.revokeRemoved(primary, previous, desired.roots);
      state.commit(next);
      return state.get(desired.primary);
    } finally {
      changing.delete(key);
    }
  }

  return {
    dispose() { active = false; },
    isChanging(key) { return changing.has(key); },
    get(request) {
      return state.get(physicalDirectory(request.primary));
    },
    async create(request) {
      return serialize(async () => {
        const { primary, roots } = validateRoots(request.paths[0], request.paths.slice(1));
        const existing = await workspaces?.resolveByPath(primary);
        const previous = state.get(primary);
        // Creating an already-registered workspace must not erase its extras.
        const combined = validateRoots(primary, existing ? [...new Set([...previous.roots, ...roots])] : roots);
        const workspace = await workspaces.create(primary);
        const saved = await update(primary, combined.roots, previous.revision);
        return { ...saved, workspaceId: workspace.id };
      });
    },
    /**
     * Make an attached directory the primary of a NEW workspace. A session's
     * cwd is immutable, so switching primary cannot happen in place: the caller
     * gets the new workspace id and navigates to it.
     */
    async promote(request) {
      return serialize(async () => {
        const from = physicalDirectory(request.primary);
        const before = state.get(from);
        if (before.revision !== request.revision) throw new Error('目录清单已被其他窗口更新，请重新载入后再保存');
        if (!before.roots.some(dir => pathKey(dir) === pathKey(request.target))) throw new Error('目标目录不在附加目录清单中');
        const target = physicalDirectory(request.target);
        const workspace = await workspaces.create(target);
        const previous = state.get(target);
        const carry = [...new Set([from, ...before.roots.filter(dir => pathKey(dir) !== pathKey(target)), ...previous.roots])];
        const next = state.prepare(target, carry, previous.revision);
        state.commit(next);
        return { ...state.get(target), workspaceId: workspace.id ?? workspace.id, from };
      });
    },
    async save(request) {
      return serialize(async () => {
        const primary = physicalDirectory(request.primary);
        if (workspaces && !await workspaces.resolveByPath(primary)) throw new Error('工作区已被移除，请刷新列表');
        return update(primary, request.roots, request.revision);
      });
    },
    browse(request) {
      if (!request.path && process.platform === 'win32') {
        const entries = [];
        for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
          const path = `${letter}:\\`;
          if (existsSync(path)) entries.push({ name: path, path });
        }
        return { path: '', parent: null, entries, truncated: false };
      }
      const path = physicalDirectory(request.path || homedir());
      const all = readdirSync(path, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && !entry.isSymbolicLink())
        .sort((a, b) => a.name.localeCompare(b.name));
      const parent = parse(path).root === path ? (process.platform === 'win32' ? '' : null) : dirname(path);
      return {
        path,
        parent,
        entries: all.slice(0, 500).map(entry => ({ name: entry.name, path: join(path, entry.name) })),
        truncated: all.length > 500,
      };
    },
  };
}
