/** Shared strict Remote descriptors; no browser or Host side effects. */
export function multiRootRemoteDefinition() {
  const pkg = 'dsh-multi-root-workspace';
  const object = (value, keys) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected an object');
    if (Object.keys(value).some(key => !keys.includes(key))) throw new TypeError('Unknown request field');
    return value;
  };
  const text = value => {
    if (typeof value !== 'string' || !value.trim() || value.length > 32768) throw new TypeError('Expected a non-empty path or identifier');
    return value;
  };
  const codecs = {
    catalog: () => ({ parse: value => { object(value, []); return {}; } }),
    ping: () => ({ parse: value => { object(value, []); return {}; } }),
    promote: () => ({ parse: value => {
      object(value, ['primary', 'target', 'revision']);
      if (!Number.isSafeInteger(value.revision) || value.revision < 0) throw new TypeError('Expected a revision');
      return { primary: text(value.primary), target: text(value.target), revision: value.revision };
    } }),
    create: () => ({ parse: value => {
      object(value, ['paths']);
      if (!Array.isArray(value.paths) || value.paths.length < 1 || value.paths.length > 33) throw new TypeError('Select 1–33 directories');
      return { paths: value.paths.map(text) };
    } }),
    get: () => ({ parse: value => { object(value, ['primary']); return { primary: text(value.primary) }; } }),
    save: () => ({ parse: value => {
      object(value, ['primary', 'roots', 'revision']);
      if (!Array.isArray(value.roots) || value.roots.length > 32) throw new TypeError('At most 32 extra directories');
      if (!Number.isSafeInteger(value.revision) || value.revision < 0) throw new TypeError('Expected a revision');
      return { primary: text(value.primary), roots: value.roots.map(text), revision: value.revision };
    } }),
    browse: () => ({ parse: value => { object(value, ['path']); return { path: value.path === '' ? '' : text(value.path) }; } }),
  };
  const descriptors = ['catalog', 'ping', 'create', 'get', 'save', 'promote', 'browse'].map(method => ({
    id: `${pkg}#multiRoot/${method}`, service: 'multiRoot', namespace: 'multiRoot', method,
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', codec: { mode: 'strict', typeSymbol: `${pkg}#${method}Request`, create: codecs[method] } }],
    result: { mode: 'strict', typeSymbol: `${pkg}#${method}Result`, create: () => ({ parse: value => value }) },
  }));
  return { package: pkg, descriptors };
}
export function multiRootHostDefinition() {
  const remote = multiRootRemoteDefinition();
  return { package: remote.package, face: 'host', schemas: [], invocations: remote.descriptors, model: {} };
}
