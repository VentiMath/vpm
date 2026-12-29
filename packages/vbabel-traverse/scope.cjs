"use strict";
const t = require("vbabel-types");
const { isBuiltin } = require("vbabel-helper-globals");
const dict = () => Object.create(null);
class Binding {
  constructor(kind, identifier, path, scope) {
    Object.assign(this, {
      kind,
      identifier,
      path,
      scope,
      constant: kind !== "module" || path.isImportNamespaceSpecifier(),
      referencePaths: [],
      constantViolations: [],
    });
  }
  get references() {
    return this.referencePaths.length;
  }
  get referenced() {
    return this.references > 0;
  }
  reference(p) {
    if (this.referencePaths.at(-1) !== p) this.referencePaths.push(p);
  }
  reassign(p) {
    this.constant = false;
    if (!this.constantViolations.includes(p)) this.constantViolations.push(p);
  }
}
const functions = new Set(t.FLIPPED_ALIAS_KEYS.Function);
const uses = new Set([
  "Identifier",
  "JSXIdentifier",
  "AssignmentExpression",
  "UpdateExpression",
  "ForInStatement",
  "ForOfStatement",
  "ExportNamedDeclaration",
  "ExportDefaultDeclaration",
]);
function declare(path) {
  const s = path.scope,
    n = path.node;
  switch (path.type) {
    case "VariableDeclarator": {
      const kind = path.parent.kind;
      (kind === "var"
        ? s.getFunctionParent() || s.getProgramParent()
        : s
      ).registerBinding(kind, path.get("id"), path);
      break;
    }
    case "FunctionDeclaration":
      if (n.id)
        (s.parent || s).registerBinding("hoisted", path.get("id"), path);
      break;
    case "ClassDeclaration":
      if (n.id) {
        const owner = s.parent || s;
        owner.registerBinding("let", path.get("id"), path);
        s.bindings[n.id.name] = owner.bindings[n.id.name];
      }
      break;
    case "FunctionExpression":
    case "ClassExpression":
      if (n.id) s.registerBinding("local", path.get("id"), path);
      break;
    case "CatchClause":
      if (n.param) s.registerBinding("let", path.get("param"), path);
      break;
    case "ImportSpecifier":
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
      s.registerBinding(
        n.importKind === "type" || path.parent.importKind === "type"
          ? "unknown"
          : "module",
        path.get("local"),
        path,
      );
      break;
  }
  if (functions.has(path.type))
    for (const p of path.get("params")) s.registerBinding("param", p);
}
function record(path) {
  const s = path.scope,
    n = path.node;
  if (
    path.isAssignmentExpression() ||
    path.isUpdateExpression() ||
    path.isForXStatement()
  ) {
    for (const name of Object.keys(
      t.getAssignmentIdentifiers(n.argument || n.left),
    )) {
      const b = s.getBinding(name);
      if (b) b.reassign(path);
      else s.addGlobal(n.left || n.argument);
    }
  } else if (
    (path.isExportNamedDeclaration() || path.isExportDefaultDeclaration()) &&
    n.declaration
  ) {
    for (const name of Object.keys(t.getOuterBindingIdentifiers(n.declaration)))
      s.getBinding(name)?.reference(path);
  } else if (path.isReferencedIdentifier()) {
    const b = s.getBinding(n.name);
    if (b) b.reference(path);
    else s.addGlobal(n);
  }
}
let scopeId = 0;
class Scope {
  constructor(path) {
    this.path = path;
    this.uid = ++scopeId;
    this.block = path.node;
    this.bindings = dict();
    this.globals = dict();
    this.uids = dict();
    this.references = dict();
    this.data = dict();
  }
  get parent() {
    return this.path.outerScope;
  }
  get parentBlock() {
    return this.parent?.block;
  }
  get hub() {
    return this.path.hub;
  }
  init() {
    if (!this.initialized) this.crawl();
  }
  crawl() {
    // Bind declarations before looking up references. This handles references
    // preceding a declaration and lets hoisted vars escape inner blocks.
    const root = this.getProgramParent(),
      later = [];
    root.globals = dict();
    root.references = dict();
    function index(path) {
      const s = path.scope;
      if (s?.path === path) {
        s.bindings = dict();
        s.initialized = true;
      }
      if (!s) return;
      declare(path);
      if (uses.has(path.type)) later.push(path);
      path.eachChild(index);
    }
    index(root.path);
    for (const p of later) record(p);
  }
  registerBinding(kind, pattern, owner = pattern) {
    const ids = t.getBindingIdentifiers(pattern.node);
    for (const [key, id] of Object.entries(ids)) {
      const prev = this.bindings[key];
      if (prev) {
        if (prev.identifier !== id) {
          if (
            (["const", "let", "module"].includes(kind) ||
              ["const", "let", "module"].includes(prev.kind)) &&
            prev.kind !== "local"
          )
            throw pattern.buildCodeFrameError(
              "Duplicate declaration " + key,
              TypeError,
            );
          prev.reassign(owner);
        }
      } else this.bindings[key] = new Binding(kind, id, owner, this);
      this.getProgramParent().references[key] = true;
    }
  }
  registerDeclaration(path) {
    if (path.isVariableDeclaration())
      for (const p of path.get("declarations")) declare(p);
    else if (path.isImportDeclaration())
      for (const p of path.get("specifiers")) declare(p);
    else declare(path);
  }
  getProgramParent() {
    let cur = this;
    while (cur.parent) cur = cur.parent;
    return cur;
  }
  getFunctionParent() {
    for (let s = this; s; s = s.parent)
      if (s.path.isFunction() || s.path.isStaticBlock()) return s;
    return null;
  }
  getBlockParent() {
    for (let s = this; s; s = s.parent) if (s.path.isBlockParent()) return s;
    return this.getProgramParent();
  }
  getOwnBinding(name) {
    return this.bindings[name];
  }
  hasOwnBinding(name) {
    return !!this.bindings[name];
  }
  getBinding(name) {
    for (let cur = this; cur; cur = cur.parent) {
      if (cur.bindings[name]) return cur.bindings[name];
      if (
        name === "arguments" &&
        cur.path.isFunction() &&
        !cur.path.isArrowFunctionExpression()
      )
        break;
    }
  }
  getBindingIdentifier(name) {
    return this.getBinding(name)?.identifier;
  }
  bindingIdentifierEquals(name, id) {
    return this.getBindingIdentifier(name) === id;
  }
  hasBinding(name, opts) {
    if (!name) return false;
    return (
      !!this.getBinding(name) ||
      (!opts?.noUids && this.hasUid(name)) ||
      (!(opts === true || opts?.noGlobals) &&
        (name === "arguments" ||
          name === "undefined" ||
          name === "Infinity" ||
          name === "NaN" ||
          isBuiltin(name)))
    );
  }
  hasGlobal(name) {
    return !!this.getProgramParent().globals[name];
  }
  hasUid(name) {
    return !!this.getProgramParent().uids[name];
  }
  hasReference(name) {
    return !!this.getProgramParent().references[name];
  }
  addGlobal(id) {
    if (id?.name) this.getProgramParent().globals[id.name] = id;
  }
  getAllBindings() {
    const out = dict();
    for (let s = this; s; s = s.parent)
      for (const [k, b] of Object.entries(s.bindings)) out[k] ??= b;
    return out;
  }
  removeOwnBinding(name) {
    delete this.bindings[name];
  }
  removeBinding(name) {
    this.getBinding(name)?.scope.removeOwnBinding(name);
  }
  generateUid(hint = "temp") {
    const root = this.getProgramParent();
    const prefix = "_" + t.toIdentifier(hint).replace(/^_+|\d+$/g, "");
    // Use every one-digit suffix before moving on to two digits.
    let name = prefix,
      i = 0;
    while (root.references[name] || root.globals[name] || root.uids[name]) {
      name = prefix + (i < 10 ? (i + 2) % 10 : i);
      i++;
    }
    root.uids[name] = root.references[name] = true;
    return name;
  }
  generateUidIdentifier(hint) {
    return t.identifier(this.generateUid(hint));
  }
  generateUidBasedOnNode(node, fallback) {
    function hint(n) {
      if (!n) return "";
      if (n.name) return n.name;
      if (n.type === "ThisExpression") return "this";
      if (n.object)
        return [hint(n.object), hint(n.property)].filter(Boolean).join("$");
      if (n.value != null) return String(n.value);
      return hint(n.id || n.callee || n.argument);
    }
    return this.generateUid(hint(node).slice(0, 20) || fallback);
  }
  generateUidIdentifierBasedOnNode(node, fallback) {
    return t.identifier(this.generateUidBasedOnNode(node, fallback));
  }
  generateDeclaredUidIdentifier(name) {
    const id = this.generateUidIdentifier(name);
    this.push({ id: t.cloneNode(id) });
    return id;
  }
  buildUndefinedNode() {
    return t.unaryExpression("void", t.numericLiteral(0));
  }
  isStatic(n) {
    return (
      t.isThisExpression(n) ||
      t.isSuper(n) ||
      (t.isIdentifier(n) && !!this.getBinding(n.name)?.constant)
    );
  }
  isPure(n, constantsOnly = false) {
    if (t.isIdentifier(n)) {
      const b = this.getBinding(n.name);
      return !!b && (!constantsOnly || b.constant);
    }
    return (
      t.isPureish(n) ||
      t.isThisExpression(n) ||
      t.isArrowFunctionExpression(n) ||
      t.isFunctionExpression(n)
    );
  }
  maybeGenerateMemoised(node, dontPush) {
    if (this.isStatic(node)) return null;
    const id = this.generateUidIdentifierBasedOnNode(node);
    if (!dontPush) this.push({ id: t.cloneNode(id) });
    return id;
  }
  push({ id, init = null, kind = "var", _blockHoist = 2, unique = false }) {
    let block = this.getBlockParent().path;
    if (
      !block.isProgram() &&
      !block.isBlockStatement() &&
      !block.isStaticBlock()
    ) {
      block.ensureBlock();
      block = block.get("body");
    }
    const key = "declaration:" + kind + ":" + _blockHoist;
    let created = !unique && block.getData(key);
    if (
      !created ||
      created.removed ||
      !block.node.body.includes(created.node)
    ) {
      const declaration = t.variableDeclaration(kind, []);
      declaration._blockHoist = _blockHoist;
      [created] = block.unshiftContainer("body", declaration);
      if (!unique) block.setData(key, created);
    }
    const [item] = created.pushContainer(
      "declarations",
      t.variableDeclarator(id, init),
    );
    declare(item);
  }
  rename(from, to = this.generateUid(from)) {
    const b = this.getBinding(from);
    if (!b || to === from) return;
    b.identifier.name = to;
    for (const p of b.referencePaths) {
      if (p.node?.name === from) {
        p.node.name = to;
        if (p.parent?.shorthand) p.parent.shorthand = false;
      }
    }
    for (const p of b.constantViolations) {
      const id = t.getAssignmentIdentifiers(p.node.argument || p.node.left)[
        from
      ];
      if (id) id.name = to;
    }
    delete b.scope.bindings[from];
    b.scope.bindings[to] = b;
    this.getProgramParent().references[to] = true;
  }
  traverse(node, visitor, state) {
    require("./index.cjs").default(node, visitor, this, state, this.path);
  }
  getData(name) {
    return this.data[name] ?? this.parent?.getData(name);
  }
  setData(name, value) {
    return (this.data[name] = value);
  }
}
module.exports = { Scope };
