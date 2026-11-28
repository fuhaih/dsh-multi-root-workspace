/**
 * Wiring harness: executes the built client bundle with a mocked DSH client
 * runtime and asserts the registrations it makes. Not a visual test.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const bundle = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

function mockReact() {
  const h = (type, props, ...children) => ({ type, props: { ...(props ?? {}), children } });
  const hook = initial => [typeof initial === 'function' ? initial() : initial, () => {}];
  return {
    createElement: h,
    Fragment: 'Fragment',
    useState: hook,
    useReducer: (r, i) => hook(i),
    useEffect: () => {},
    useLayoutEffect: () => {},
    useMemo: fn => fn(),
    useCallback: fn => fn,
    useRef: value => ({ current: value }),
    useId: () => 'id',
  };
}

const registrations = [];
const injections = [];
const menus = [];
const locales = [];
const remoteCalls = [];

const ctx = {
  locale: {
    register(ns, locale) { locales.push(`${ns}:${locale}`); return () => {}; },
    bind: () => key => key,
  },
  remote: {
    async $mount(contribution) {
      registrations.push({ mount: contribution.package, descriptors: contribution.descriptors?.length ?? 0 });
      return async () => {};
    },
    multiRoot: new Proxy({}, {
      get: (_t, method) => async request => {
        remoteCalls.push(`${String(method)}:${JSON.stringify(request)}`);
        return { ok: true, value: { primary: request?.primary ?? 'P', roots: [], revision: 2, workspaceId: 'w1' } };
      },
    }),
  },
  slots: {
    inject(key, factory) { injections.push(key); const out = factory(); return () => out; },
    register(options, Component) {
      registrations.push({ slot: options.name, priority: options.priority, component: Component });
      return () => {};
    },
  },
  uiWorkspace: {
    async pickDirectory() { return null; },
    async listDirectory() { return { path: 'C:\\', home: 'C:\\', crumbs: [], entries: [], truncated: false }; },
    async createDirectory() { return 'C:\\new'; },
  },
  contextMenus: {
    register(config) { menus.push(config); return () => {}; },
  },
  effect(fn) { const out = typeof fn === 'function' ? fn() : undefined; return () => { if (typeof out === 'function') out(); }; },
};

let factory;
const window = {
  __ModuleLoader__: { load({ id, factory: created }) { factory = created; window.__loadedId = id; } },
};
const documentStub = {
  head: { appendChild() {}, removeChild() {} },
  body: { appendChild() {}, removeChild() {} },
  createElement: () => ({ setAttribute() {}, remove() {}, textContent: '', style: {} }),
  addEventListener() {}, removeEventListener() {},
};
const sandbox = {
  window,
  document: documentStub,
  globalThis: { __ModuleLoader__: window.__ModuleLoader__, __DSH_DIRECTORY_PICKER__: undefined },
  console,
  setTimeout,
};
sandbox.globalThis.globalThis = sandbox.globalThis;
vm.createContext(sandbox);
vm.runInContext(bundle, sandbox, { filename: 'client.js' });

const module = factory(specifier => {
  if (specifier === 'react') return mockReact();
  if (specifier === 'react-dom') return { createPortal: node => node };
  throw new Error(`unexpected require: ${specifier}`);
});

const dispose = await module.apply(ctx);

const flows = registrations.filter(r => r.slot);
const failures = [];
if (!window.__loadedId) failures.push('bundle id not declared');
if (window.__loadedId !== 'dsh-multi-root-workspace') failures.push(`wrong id: ${window.__loadedId}`);
for (const name of ['sidebar.workspaces.directoryFlow', 'conversation.hero.workspace.directoryFlow', 'workspace.picker.directoryFlow']) {
  if (!flows.some(f => f.slot === name)) failures.push(`missing flow registration: ${name}`);
}
if (!registrations.some(r => r.mount === 'dsh-multi-root-workspace' && r.descriptors === 7)) failures.push('remote contribution not mounted with 7 descriptors');
if (!menus.some(m => m.target === 'workspace' && m.order === 200)) failures.push('workspace context menu not registered');
if (locales.length < 2) failures.push('locale dictionaries not registered');
if (typeof dispose !== 'function') failures.push('apply did not return a disposer');

// --- behaviour: the create panel's degraded path calls owner onPicked directly ---
const flow = flows.find(f => f.slot === 'sidebar.workspaces.directoryFlow');
const picked = [];
let tree;
try {
  tree = flow.component({
    open: true, busy: false, t: key => key,
    pickDirectory: async () => 'C:\\fallback-target',
    browse: async () => ({ path: 'C:\\', entries: [], parent: null, truncated: false }),
    create: async () => ({ primary: 'C:\\host-target' }),
    onPicked: path => picked.push(path), onCancel: () => {}, onError: () => {},
  });
} catch (error) {
  failures.push('create panel threw while rendering: ' + error.message);
}
const walk = (node, out = []) => {
  if (!node || typeof node !== 'object') return out;
  out.push(node);
  const kids = [node.props?.children, node.props?.footer].flat(4);
  for (const child of kids) walk(child, out);
  return out;
};
const nodes = tree ? walk(tree) : [];
// The panel delegates rendering to its editor component; assert the degraded
// path it hands that editor actually hands a picked path to the owner.
const fallback = nodes.find(n => typeof n.props?.onFallback === 'function');
if (!fallback) failures.push('create panel exposes no system-picker fallback');
else {
  await fallback.props.onFallback();
  if (picked[0] !== 'C:\\fallback-target') failures.push('fallback did not hand the picked path to the owner: ' + JSON.stringify(picked));
}
await dispose();

console.log(JSON.stringify({
  loadedId: window.__loadedId,
  injected: injections,
  flows: flows.map(f => `${f.slot}@${f.priority}`),
  remoteMounted: registrations.filter(r => r.mount).map(r => `${r.mount}(${r.descriptors})`),
  workspaceMenus: menus.map(m => `${m.target}@${m.order}`),
  locales,
  disposer: typeof dispose,
  failures,
}, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
