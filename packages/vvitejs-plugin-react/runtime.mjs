// This module lives for one development page. Each file evaluation supplies
// new component objects. The renderer holds the identity of each family.
const ids = new Map(),
  families = new WeakMap(),
  changed = new WeakMap();
const signatures = new WeakMap(),
  pending = new Map();
const roots = new Map(),
  renderers = new Map();
const memo = Symbol.for("react.memo"),
  forward = Symbol.for("react.forward_ref");
const object = (x) =>
  typeof x === "function" || (x !== null && typeof x === "object");

function trackRenderer(id, renderer) {
  if (
    typeof renderer?.scheduleRefresh === "function" &&
    typeof renderer.setRefreshHandler === "function"
  )
    renderers.set(id, renderer);
}
export function install(host) {
  let hook = host.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (!hook) {
    hook = {
      supportsFiber: true,
      renderers: new Map(),
      onCommitFiberUnmount() {},
      inject(renderer) {
        const id = this.renderers.size + 1;
        this.renderers.set(id, renderer);
        return id;
      },
    };
    host.__REACT_DEVTOOLS_GLOBAL_HOOK__ = hook;
  }
  if (hook.isDisabled || hook.inject?.vpmRefresh) return;
  hook.renderers?.forEach((renderer, id) => trackRenderer(id, renderer));
  const inject = hook.inject,
    commit = hook.onCommitFiberRoot;
  hook.inject = function (renderer, ...rest) {
    const id = inject.call(this, renderer, ...rest);
    trackRenderer(id, renderer);
    return id;
  };
  hook.inject.vpmRefresh = true;
  hook.onCommitFiberRoot = function (id, root, ...rest) {
    const renderer = renderers.get(id);
    if (renderer) {
      if (root.current?.memoizedState?.element != null)
        roots.set(root, renderer);
      else roots.delete(root);
    }
    return commit?.call(this, id, root, ...rest);
  };
}
export function register(type, id) {
  if (!object(type) || families.has(type)) return;
  let family = ids.get(id);
  if (!family) {
    family = { current: type };
    ids.set(id, family);
  } else pending.set(family, type);
  families.set(type, family);
  if (type.$$typeof === memo) register(type.type, id + "/type");
  if (type.$$typeof === forward) register(type.render, id + "/render");
}
// Custom hooks can be declared after the component. Capture their identities
// when React first calls the component, before a hot edit replaces the module.
function shape(type, ancestors = new Set()) {
  const item = signatures.get(type);
  if (!item) return "";
  if (item.reset || ancestors.has(type)) return null;
  if (item.shape !== undefined) return item.shape;
  ancestors.add(type);
  try {
    const parts = [item.key];
    for (const hook of item.hooks?.() ?? []) {
      if (typeof hook !== "function") return (item.shape = null);
      const nested = shape(hook, ancestors);
      if (nested === null) return (item.shape = null);
      parts.push(nested);
    }
    return (item.shape = JSON.stringify(parts));
  } catch {
    return (item.shape = null);
  } finally {
    ancestors.delete(type);
  }
}
export function signature(force = false) {
  let first;
  return function (type, key, reset = false, hooks) {
    if (arguments.length === 0) {
      if (first) shape(first);
      return;
    }
    if (object(type)) {
      first ??= type;
      const item = { key, reset: force || reset, hooks };
      signatures.set(type, item);
      if (type.$$typeof === memo && object(type.type))
        signatures.set(type.type, item);
      if (type.$$typeof === forward && object(type.render))
        signatures.set(type.render, item);
    }
    return type;
  };
}
function canKeep(a, b) {
  if (typeof a !== typeof b || a.$$typeof !== b.$$typeof) return false;
  if (a.prototype?.isReactComponent || b.prototype?.isReactComponent)
    return false;
  const prev = shape(a);
  return prev !== null && prev === shape(b);
}
let scheduled = false;
function flush() {
  scheduled = false;
  if (!pending.size) return;
  const updatedFamilies = new Set(),
    staleFamilies = new Set();
  for (const [family, next] of pending) {
    const old = family.current;
    changed.set(old, family);
    changed.set(next, family);
    (canKeep(old, next) ? updatedFamilies : staleFamilies).add(family);
    family.current = next;
  }
  pending.clear();
  for (const r of renderers.values())
    r.setRefreshHandler((type) => changed.get(type));
  for (const [root, r] of [...roots])
    r.scheduleRefresh(root, { updatedFamilies, staleFamilies });
}
function component(type) {
  if (typeof type === "function")
    return (
      !!type.prototype?.isReactComponent ||
      /^[A-Z]/.test(type.displayName || type.name)
    );
  return type?.$$typeof === memo || type?.$$typeof === forward;
}
const keys = (ns) => Object.keys(ns).filter((k) => k !== "__esModule");
export function exportsFor(file, ns) {
  for (const name of keys(ns))
    if (component(ns[name])) register(ns[name], file + ":export:" + name);
}
export function accept(file, before, next) {
  const names = keys(before);
  if (!names.length || names.length !== keys(next).length) return false;
  for (const name of names) {
    if (!Object.hasOwn(next, name)) return false;
    const type = next[name];
    if (component(type) !== component(before[name])) return false;
    if (!component(type) && type !== before[name]) return false;
  }
  exportsFor(file, next);
  if (!scheduled) {
    scheduled = true;
    queueMicrotask(flush);
  }
  return true;
}
if (typeof window !== "undefined") install(window);
