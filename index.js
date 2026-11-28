/**
 * Multi-root workspaces for DeepSeek Harness.
 *
 * The package's default export is the Remote service itself, so the loader
 * mounts it as a top-level entry — the same shape the shipped controllers use.
 * A service constructed inside another plugin's `apply` would stay scoped to
 * that plugin fiber, where the API gateway cannot resolve it.
 */

import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import { appendFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { WorkspaceState, GrantSet, pathKey } from './workspace-state.js';
import { multiRootHostDefinition } from './remote-definition.js';
import { operations, augmentPolicy, ensureOwner } from './operations.js';

const ENTRY = {
  '@deepseek-ai/dsh-typert-protocol': 'lib/index.js',
  '@deepseek-ai/dsh-sandbox-windows-acl': 'lib/index.js',
  '@deepseek-ai/dsh-atomic-write': 'lib/index.js',
};

async function load(pkg) {
  const resources = process.resourcesPath || join(process.execPath, '..', 'resources');
  const roots = [
    join(resources, 'app.asar', 'dsh', 'node_modules'),
    join(resources, 'app.asar.unpacked', 'dsh', 'node_modules'),
    process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR, '..', '..') : undefined,
  ].filter(Boolean);
  for (const root of roots) {
    try { return await import(pathToFileURL(join(root, pkg, ENTRY[pkg])).href); } catch { /* next root */ }
  }
  throw new Error('multi-root: cannot load ' + pkg);
}

const protocol = await load('@deepseek-ai/dsh-typert-protocol');
const atomic = await load('@deepseek-ai/dsh-atomic-write');
const acl = process.platform === 'win32' ? await load('@deepseek-ai/dsh-sandbox-windows-acl') : null;

export default class MultiRootService extends protocol.TypertRemoteService {
  static inject = ['sandboxPolicy', 'systemPrompt', 'typert'];

  constructor(ctx, config) {
    super(ctx, 'multiRoot');
    const profileDir = process.env.DSH_PROFILE_DIR
      || join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'profiles', process.env.DSH_PROFILE || 'desktop');
    const state = new WorkspaceState(join(profileDir, '.multi-root', 'workspaces-v2.json'));
    const grants = acl ? new GrantSet(acl) : null;
    if (config?.roots?.length) ctx.logger.warn('multi-root: v1 global roots ignored; configure each workspace through Manage directories');
    const ops = operations({
      state,
      grants,
      withLock: operation => atomic.withFileLock(state.file, operation),
      workspaces: {
        list: () => ctx.get('workspaceRegistry')?.list() ?? [],
        resolveByPath: primary => ctx.get('workspaceRegistry')?.resolveByPath(primary),
        create: primary => {
          const registry = ctx.get('workspaceRegistry');
          if (!registry) throw new Error('工作区服务不可用，无法创建工作区');
          return registry.create(primary);
        },
        activity: sessionId => ctx.waterfall('workspace/session-activity', { sessionId }, () => Promise.resolve([])).then(list => list.length),
      },
      logger: ctx.logger,
    });

    const owner = invocation => ensureOwner(protocol.principalOf(invocation));
    this.catalog = async request => {
      owner(this.ctx?.invocation ?? ctx.invocation);
      return { workspaces: (ctx.get('workspaceRegistry')?.list() ?? []).map(w => ({ primary: w.path, title: w.title, workspaceId: w.id, ...state.get(w.path) })) };
    };
    this.ping = async request => {
      try {
        mkdirSync(join(profileDir, '.multi-root'), { recursive: true });
        appendFileSync(join(profileDir, '.multi-root', 'client-ping.log'), new Date().toISOString() + ' client reached host\n');
      } catch { /* diagnosis only */ }
      return { ok: true };
    };
    this.get = async request => { owner(this.ctx?.invocation ?? ctx.invocation); return ops.get(request); };
    this.create = async request => { owner(this.ctx?.invocation ?? ctx.invocation); return ops.create(request); };
    this.save = async request => { owner(this.ctx?.invocation ?? ctx.invocation); return ops.save(request); };
    this.promote = async request => { owner(this.ctx?.invocation ?? ctx.invocation); return ops.promote(request); };
    this.browse = async request => { owner(this.ctx?.invocation ?? ctx.invocation); return ops.browse(request); };

    ctx.typert.register(multiRootHostDefinition());

    const policyService = ctx.sandboxPolicy;
    const priorResolve = policyService.resolve;
    const patchedResolve = function (options) {
      return augmentPolicy(priorResolve.call(this, options), { state, grants, isChanging: ops.isChanging });
    };
    policyService.resolve = patchedResolve;

    ctx.systemPrompt.section({
      name: 'multi-root:directories',
      order: 45,
      text: context => {
        const primary = context.agent?.session?.header?.cwd;
        if (!primary) return '';
        const roots = state.get(primary).roots;
        if (!roots.length) return '';
        return 'User-approved additional workspace directories:\n' + roots.map(dir => '- ' + dir).join('\n') +
          '\nUse absolute paths for these directories. Under workspace-write, file tools and sandboxed commands may modify them together with the primary workspace. Do not request the user to repeat these paths. Read-only still forbids writes; Full access bypasses directory restrictions. Directory grants can only be changed by the user interface.';
      },
    });

    ctx.effect(() => () => {
      ops.dispose();
      if (policyService.resolve === patchedResolve) policyService.resolve = priorResolve;
      try { grants?.dispose(); } catch (error) { ctx.logger.error('multi-root cleanup failed: %s', error.message); }
    });
  }
}
