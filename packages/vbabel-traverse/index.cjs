"use strict";
const t = require("vbabel-types");
const { keys, visitors } = require("./visitors.cjs");
const { Scope } = require("./scope.cjs");
let cacheByParent = new WeakMap();
const pathsFor = (parent) => {
  let map = cacheByParent.get(parent);
  if (!map) cacheByParent.set(parent, (map = new Map()));
  return map;
};
class Hub {
  getCode() {}
  getScope() {}
  addHelper(name) {
    throw new Error("No helper provider for " + name);
  }
  buildError(node, message, ErrorType = TypeError) {
    return new ErrorType(message);
  }
}
const scopes = new Set([
  ...t.FLIPPED_ALIAS_KEYS.Scopable,
  ...t.FLIPPED_ALIAS_KEYS.Pattern,
]);
class NodePath {
  static get({
    parentPath = null,
    parent = parentPath?.node,
    container = parent,
    listKey,
    key,
    hub = parentPath?.hub,
  }) {
    const node = container[key];
    const map = node && pathsFor(parent);
    const old = map?.get(node);
    if (old && old.container === container && !old.removed) {
      old.key = key;
      old.parentPath = parentPath;
      old.hub = hub;
      return old;
    }
    const path = new NodePath();
    path.parent = parent;
    path.parentPath = parentPath;
    path.container = container;
    path.key = key;
    path.listKey = listKey;
    path.hub = hub;
    path.node = node;
    path.type = node?.type;
    path.removed = false;
    if (node) map.set(node, path);
    return path;
  }
  get parentKey() {
    return this.listKey ?? this.key;
  }
  get inList() {
    return this.listKey != null;
  }
  get outerScope() {
    let p = this.parentPath;
    if (
      p &&
      ((((this.key === "key" && p.node.computed) ||
        this.parentKey === "decorators") &&
        p.isMethod()) ||
        (this.key === "discriminant" && p.isSwitchStatement()))
    )
      p = p.parentPath;
    return p?.scope || this.inheritedScope;
  }
  setScope() {
    const outer = this.outerScope;
    if (this.isScope()) {
      if (this.scope?.path !== this) this.scope = new Scope(this);
    } else this.scope = outer;
    return this;
  }
  setContext(context) {
    this.context = context;
    this.state = context?.state;
    this.opts = context?.opts;
    this.shouldSkip = this.shouldStop = false;
    this.skipKeys = null;
    if (!this.opts?.noScope) {
      this.setScope();
      this.scope?.init();
    }
    return this;
  }
  getData(key, fallback) {
    if (fallback !== undefined)
      (this.data ??= new Map()).has(key) || this.data.set(key, fallback);
    return this.data?.get(key);
  }
  setData(key, value) {
    (this.data ??= new Map()).set(key, value);
    return value;
  }
  getSource() {
    return this.hub?.getCode()?.slice(this.node.start, this.node.end) ?? "";
  }
  buildCodeFrameError(message, E = SyntaxError) {
    return this.hub?.buildError(this.node, message, E) ?? new E(message);
  }
  isInStrictMode() {
    for (let p = this; p; p = p.parentPath) {
      if (p.isClass() || p.isProgram({ sourceType: "module" })) return true;
      const body = p.isProgram() ? p.node : p.isFunction() ? p.node.body : null;
      if (body?.directives?.some((d) => d.value.value === "use strict"))
        return true;
      // Source readers can also leave the directive prologue in the body.
      if (Array.isArray(body?.body))
        for (const line of body.body) {
          if (
            !t.isExpressionStatement(line) ||
            !t.isStringLiteral(line.expression)
          )
            break;
          if (line.expression.value === "use strict") return true;
        }
    }
    return false;
  }
  isScope() {
    return scopes.has(this.type) && t.isScope(this.node, this.parent);
  }
  isReferenced() {
    return t.isReferenced(this.node, this.parent, this.parentPath?.parent);
  }
  isReferencedIdentifier(opts) {
    if (this.isJSXIdentifier()) {
      if (
        this.parent?.type !== "JSXMemberExpression" &&
        /^[a-z]/.test(this.node.name)
      )
        return false;
    } else if (!this.isIdentifier()) return false;
    return (!opts || t.shallowEqual(this.node, opts)) && this.isReferenced();
  }
  isBindingIdentifier(opts) {
    return (
      this.isIdentifier(opts) &&
      t.isBinding(this.node, this.parent, this.parentPath?.parent)
    );
  }
  isReferencedMemberExpression() {
    return this.isMemberExpression() && this.isReferenced();
  }
  isBlockScoped() {
    return t.isBlockScoped(this.node);
  }
  isVar() {
    return this.isVariableDeclaration({ kind: "var" });
  }
  isPure() {
    return !!this.scope?.isPure(this.node);
  }
  isUser() {
    return !!this.node?.loc;
  }
  isGenerated() {
    return !this.isUser();
  }
  isRestProperty() {
    return this.isRestElement() && this.parentPath.isObjectPattern();
  }
  isSpreadProperty() {
    return this.isSpreadElement() && this.parentPath.isObjectExpression();
  }
  isForAwaitStatement() {
    return this.isForOfStatement({ await: true });
  }
  is(name) {
    return this.has(name);
  }
  isnt(name) {
    return !this.has(name);
  }
  has(name) {
    const value = this.node?.[name];
    return Array.isArray(value) ? value.length > 0 : !!value;
  }
  equals(name, value) {
    return this.node?.[name] === value;
  }
  getBindingIdentifiers(...args) {
    return t.getBindingIdentifiers(this.node, ...args);
  }
  getOuterBindingIdentifiers(...args) {
    return t.getOuterBindingIdentifiers(this.node, ...args);
  }
  matchesPattern(...args) {
    return t.matchesPattern(this.node, ...args);
  }
  referencesImport(source, imported) {
    if (!this.isReferencedIdentifier()) return false;
    const p = this.scope?.getBinding(this.node.name)?.path;
    if (
      !p?.parentPath?.isImportDeclaration() ||
      p.parent.source.value !== source
    )
      return false;
    return (
      imported === undefined ||
      imported ===
        (p.isImportDefaultSpecifier()
          ? "default"
          : p.isImportNamespaceSpecifier()
            ? "*"
            : (p.node.imported.name ?? p.node.imported.value))
    );
  }
  resolve() {
    let p = this;
    const seen = new Set();
    while (p?.isReferencedIdentifier() && !seen.has(p)) {
      seen.add(p);
      const b = p.scope?.getBinding(p.node.name);
      if (!b?.constant || !b.path.isVariableDeclarator() || !b.path.node.init)
        break;
      p = b.path.get("init");
    }
    return p;
  }
  find(test) {
    for (let p = this; p; p = p.parentPath) if (test(p)) return p;
    return null;
  }
  findParent(test) {
    return this.parentPath?.find(test) ?? null;
  }
  getFunctionParent() {
    return this.findParent((p) => p.isFunction());
  }
  getStatementParent() {
    const result = this.find((p) => p.inList && p.isStatement());
    if (!result) throw new Error("No containing statement");
    return result;
  }
  getAncestry() {
    const list = [];
    for (let p = this; p; p = p.parentPath) list.push(p);
    return list;
  }
  isAncestor(child) {
    return child.isDescendant(this);
  }
  isDescendant(parent) {
    return !!this.findParent((p) => p === parent);
  }
  getPathLocation() {
    return this.getAncestry()
      .reverse()
      .map((p) => (p.inList ? p.listKey + "[" + p.key + "]" : p.key))
      .join(".");
  }
  child(key, listKey) {
    const p = NodePath.get({
      parentPath: this,
      key,
      listKey,
      container: listKey == null ? this.node : this.node[listKey],
    });
    if (!this.opts?.noScope && this.scope) p.setScope();
    return p;
  }
  get(name) {
    if (name.includes("."))
      return name
        .split(".")
        .reduce(
          (p, field) => (Array.isArray(p) ? p[+field] : p.get(field)),
          this,
        );
    const value = this.node[name];
    return Array.isArray(value)
      ? value.map((_, i) => this.child(i, name))
      : this.child(name);
  }
  getSibling(key) {
    return this.parentPath.child(key, this.listKey);
  }
  getPrevSibling() {
    return this.getSibling(this.key - 1);
  }
  getNextSibling() {
    return this.getSibling(this.key + 1);
  }
  eachChild(cb) {
    for (const field of keys[this.type] || []) {
      const value = this.node[field];
      if (!value) continue;
      if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++)
          if (value[i]) cb(this.child(i, field));
      } else cb(this.child(field));
    }
  }
  traverse(visitor, state) {
    traverse(this.node, visitor, this.scope, state, this);
  }
  skip() {
    this.shouldSkip = true;
  }
  stop() {
    this.shouldStop = this.shouldSkip = true;
    if (this.context) this.context.stopped = true;
  }
  skipKey(name) {
    (this.skipKeys ??= new Set()).add(name);
  }
  requeue(path = this) {
    const active = this.find((p) => p.context?.running);
    if (active && !path.removed) active.context.queue.push(path);
  }
  set(key, value) {
    this.node[key] = value;
  }
  addComment(kind, text, line) {
    t.addComment(this.node, kind, text, line);
    return this;
  }
  addComments(kind, comments) {
    t.addComments(this.node, kind, comments);
    return this;
  }
  ensureBlock() {
    const n = this.node;
    if (!n.body || Array.isArray(n.body))
      throw new TypeError("Expected a single body");
    if (t.isBlockStatement(n.body)) return n.body;
    const value = n.body;
    const inner = t.isStatement(value) ? value : t.returnStatement(value);
    n.body = t.blockStatement([inner]);
    if (n.type === "ArrowFunctionExpression") n.expression = false;
    const old = cacheByParent.get(n)?.get(value);
    if (old) {
      cacheByParent.get(n).delete(value);
      const body = this.get("body");
      const owner = value === inner ? body : body.get("body.0");
      Object.assign(old, {
        parentPath: owner,
        parent: owner.node,
        container: inner === value ? n.body.body : inner,
        listKey: inner === value ? "body" : undefined,
        key: inner === value ? 0 : "argument",
      });
      pathsFor(owner.node).set(value, old);
    }
    return n.body;
  }
  replaceWith(input) {
    if (this.removed) throw new Error("Path already removed");
    let next = input instanceof NodePath ? input.node : input;
    if (next === this.node) return [this];
    if (!next?.type) throw new TypeError("Expected a replacement node");
    if (this.isStatement() && t.isExpression(next) && this.inList)
      next = t.expressionStatement(next);
    if (this.node) t.inheritsComments(next, this.node);
    const map = pathsFor(this.parent);
    map.delete(this.node);
    this.container[this.key] = this.node = next;
    this.type = next.type;
    map.set(next, this);
    if (this.scope) this.setScope();
    this.requeue();
    return [this];
  }
  splice(field, at, count, input) {
    const nodes = Array.isArray(input) ? input : [input];
    if (!nodes.every((n) => n?.type))
      throw new TypeError("Expected syntax nodes");
    const list = this.node[field],
      map = pathsFor(this.node);
    for (const old of list.splice(at, count, ...nodes)) {
      const p = map.get(old);
      if (p) {
        p.node = null;
        p.removed = true;
        map.delete(old);
      }
    }
    for (let i = at + nodes.length; i < list.length; i++) {
      const p = map.get(list[i]);
      if (p) p.key = i;
    }
    return nodes.map((_, i) => {
      const p = this.child(at + i, field);
      this.requeue(p);
      return p;
    });
  }
  pushContainer(field, value) {
    return this.splice(field, this.node[field].length, 0, value);
  }
  unshiftContainer(field, value) {
    return this.splice(field, 0, 0, value);
  }
  replaceWithMultiple(nodes) {
    if (!this.inList) {
      if (nodes.length === 1) return this.replaceWith(nodes);
      throw new Error("Multiple replacements need a list");
    }
    return this.parentPath.splice(this.listKey, this.key, 1, nodes);
  }
  insertAfter(nodes) {
    if (!this.inList) return this.getStatementParent().insertAfter(nodes);
    return this.parentPath.splice(this.listKey, this.key + 1, 0, nodes);
  }
  insertBefore(nodes) {
    if (!this.inList) return this.getStatementParent().insertBefore(nodes);
    return this.parentPath.splice(this.listKey, this.key, 0, nodes);
  }
  remove() {
    if (this.removed) throw new Error("Path already removed");
    if (
      (this.isVariableDeclarator() && this.container.length === 1) ||
      this.parentPath?.isExpressionStatement()
    )
      return this.parentPath.remove();
    if (this.isDeclaration() || this.isVariableDeclarator())
      for (const name of Object.keys(this.getOuterBindingIdentifiers()))
        this.scope?.removeBinding(name);
    if (this.inList) this.replaceWithMultiple([]);
    else {
      pathsFor(this.parent).delete(this.node);
      this.removed = true;
      this.container[this.key] = this.node = null;
    }
  }
}
for (const type of new Set([...t.TYPES, ...Object.keys(keys)])) {
  const test = t["is" + type];
  NodePath.prototype["is" + type] ??= function (opts) {
    return (
      !!this.node &&
      (test
        ? test(this.node, opts)
        : this.type === type && (!opts || t.shallowEqual(this.node, opts)))
    );
  };
  NodePath.prototype["assert" + type] = function (opts) {
    if (!this["is" + type](opts)) throw new TypeError("Expected " + type);
  };
}

function run(path, ctx) {
  const { opts, state } = ctx;
  if (
    ctx.stopped ||
    !path.node ||
    path.removed ||
    opts.denylist?.includes(path.type) ||
    opts.shouldSkip?.(path)
  )
    return;
  const before = path.node;
  const prev = path.context,
    prevOpts = path.opts,
    prevState = path.state;
  path.context = ctx;
  path.state = state;
  path.opts = opts;
  path.shouldSkip = path.shouldStop = false;
  path.skipKeys = null;
  if (!opts.noScope && !path.scope) path.setScope();
  function invoke(list) {
    if (list)
      for (const fn of list) {
        const result = fn.call(state, path, state);
        if (result)
          throw new TypeError(
            "Visitor callbacks must be synchronous and return nothing",
          );
        if (ctx.stopped || path.shouldSkip || path.node !== before)
          return false;
      }
    return true;
  }
  try {
    if (!invoke(opts.enter) || !invoke(opts[path.type]?.enter)) return;
    const children = [];
    path.eachChild((child) => {
      if (
        !path.skipKeys?.has(child.parentKey) &&
        !opts.skipKeys?.[child.parentKey]
      )
        children.push(child);
    });
    for (const child of children) {
      run(child, ctx);
      if (ctx.stopped || path.shouldSkip || path.node !== before) return;
    }
    if (invoke(opts.exit)) invoke(opts[path.type]?.exit);
  } finally {
    path.context = prev;
    path.opts = prevOpts;
    path.state = prevState;
    if (!ctx.stopped && ctx.queue.length) {
      const pending = ctx.queue;
      ctx.queue = [];
      for (const queued of pending) run(queued, ctx);
    }
  }
}
function traverse(
  node,
  options = {},
  scope,
  state,
  parentPath,
  visitSelf = false,
) {
  if (!node) return;
  const opts = visitors.explode(options);
  let p = parentPath;
  if (!p || p.node !== node) {
    if (!opts.noScope && !scope && !t.isFile(node) && !t.isProgram(node))
      throw new Error("A subtree requires a scope or noScope");
    p = NodePath.get({
      parentPath,
      parent: { root: node },
      key: "root",
      hub: parentPath?.hub,
    });
    p.inheritedScope = scope;
  }
  if (!opts.noScope) {
    p.setScope();
    p.scope?.init();
    if (p.isFile()) {
      const program = p.get("program").setScope();
      program.scope.init();
    }
  }
  const ctx = { opts, state, stopped: false, running: true, queue: [] };
  try {
    if (visitSelf) run(p, ctx);
    else
      p.eachChild((child) => {
        if (!opts.skipKeys?.[child.parentKey]) run(child, ctx);
      });
  } finally {
    ctx.running = false;
  }
}
function clearNode(n, opts) {
  cacheByParent.delete(n);
  return t.removeProperties(n, opts);
}
function cheap(node, fn, opts) {
  if (!node?.type) return;
  fn(node, opts);
  for (const k of keys[node.type] || []) {
    const value = node[k];
    if (Array.isArray(value)) {
      for (const child of value) cheap(child, fn, opts);
    } else if (value) cheap(value, fn, opts);
  }
}
Object.assign(traverse, {
  visitors,
  explode: visitors.explode,
  verify: visitors.verify,
  cheap,
  node(node, opts, scope, state, path, skipKeys, visitSelf) {
    traverse(node, { ...opts, skipKeys }, scope, state, path, visitSelf);
  },
  clearNode,
  removeProperties(node, opts) {
    cheap(node, clearNode, opts);
    return node;
  },
  hasType(node, type, deny = []) {
    if (!node || deny.includes(node.type)) return false;
    if (node.type === type) return true;
    return (
      keys[node.type]?.some((k) =>
        Array.isArray(node[k])
          ? node[k].some((n) => traverse.hasType(n, type, deny))
          : traverse.hasType(node[k], type, deny),
      ) || false
    );
  },
  cache: {
    clear() {
      cacheByParent = new WeakMap();
    },
    clearPath() {
      cacheByParent = new WeakMap();
    },
    clearScope() {
      cacheByParent = new WeakMap();
    },
  },
});
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = traverse;
exports.NodePath = NodePath;
exports.Hub = Hub;
exports.Scope = Scope;
exports.visitors = visitors;
