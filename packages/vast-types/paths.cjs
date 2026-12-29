"use strict";
const { getFieldValue, getFieldNames, namedTypes } = require("./schema.cjs");

// Cache only the child paths that have escaped to callers. When an array
// moves, keep existing handles pointing to the same surviving elements.
class Path {
  constructor(value, parentPath = null, name = null) {
    this.value = value;
    this.name = name;
    this.parentPath = parentPath;
    this._children = null;
  }
  get(...names) {
    let path = this;
    for (let key of names) {
      if (
        Array.isArray(path.value) &&
        typeof key === "string" &&
        /^(0|[1-9][0-9]*)$/.test(key)
      )
        key = Number(key);
      const value = getFieldValue(path.value, key);
      const cache = (path._children ??= new Map());
      let child = cache.get(key);
      if (!child || child.value !== value) {
        child = new path.constructor(value, path, key);
        cache.set(key, child);
      }
      path = child;
    }
    return path;
  }
  each(fn, ctx) {
    const items = [];
    for (let i = 0; i < this.value.length; i++)
      if (i in this.value) items.push(this.get(i));
    for (const item of items) fn.call(ctx, item);
  }
  map(fn, ctx) {
    const a = [];
    this.each((p) => a.push(fn.call(ctx, p)));
    return a;
  }
  filter(fn, ctx) {
    const a = [];
    this.each((p) => {
      if (fn.call(ctx, p)) a.push(p);
    });
    return a;
  }
  // A scope can outlive a mutation. Clear only caches on the edited
  // ancestry, without constructing scopes for untouched branches.
  _invalidate() {
    for (let p = this; p; p = p.parentPath)
      if (p._scope) p._scope._bindings = null;
  }
  _splice(start, count, values) {
    const list = this.value;
    if (!Array.isArray(list)) throw TypeError("Expected an array path");
    const removed = list.splice(start, count, ...values);
    this._invalidate();
    if (this._children) {
      const next = new Map();
      for (const [i, item] of this._children) {
        if (i >= start && i < start + count) continue;
        if (i >= start + count) item.name = i + values.length - count;
        next.set(item.name, item);
      }
      this._children = next;
    }
    return removed;
  }
  insertAt(index, ...values) {
    this._splice(Math.max(0, index), 0, values);
    return this;
  }
  insertBefore(...values) {
    return this.parentPath.insertAt(this.name, ...values);
  }
  insertAfter(...values) {
    return this.parentPath.insertAt(this.name + 1, ...values);
  }
  push(...values) {
    this._splice(this.value.length, 0, values);
    return this.value.length;
  }
  pop() {
    return this.value.length
      ? this._splice(this.value.length - 1, 1, [])[0]
      : undefined;
  }
  shift() {
    return this._splice(0, this.value.length ? 1 : 0, [])[0];
  }
  unshift(...values) {
    this._splice(0, 0, values);
    return this.value.length;
  }
  replace(...values) {
    const p = this.parentPath,
      i = this.name;
    if (p && Array.isArray(p.value)) {
      if (p.value[i] !== this.value)
        throw Error("Array path no longer points to its original element");
      p._splice(i, 1, values);
    } else {
      if (values.length > 1)
        throw TypeError("Only array elements support multiple replacements");
      if (p) {
        p._invalidate();
        if (values.length) p.value[i] = values[0];
        else delete p.value[i];
      }
    }
    this.value = values[0];
    this._children = null;
    this._scope = undefined;
    if (!values.length) {
      if (p?._children?.get(i) === this) p._children.delete(i);
      return [];
    }
    p?._children?.set(i, this);
    return values.map((_, k) => (k ? p.get(i + k) : this));
  }
}

function isScope(node) {
  return (
    namedTypes.Function.check(node) ||
    [
      "Program",
      "ClassDeclaration",
      "ClassExpression",
      "CatchClause",
      "TSInterfaceDeclaration",
      "TSTypeAliasDeclaration",
    ].includes(node.type)
  );
}
class NodePath extends Path {
  get node() {
    for (let p = this; p; p = p.parentPath)
      if (namedTypes.Node.check(p.value)) return p.value;
    return null;
  }
  get parent() {
    let p = this;
    while (p && !namedTypes.Node.check(p.value)) p = p.parentPath;
    p = p?.parentPath;
    while (p && !namedTypes.Node.check(p.value)) p = p.parentPath;
    return p ?? null;
  }
  get scope() {
    if (this._scope !== undefined) return this._scope;
    const enclosing = this.parentPath?.scope ?? null;
    return (this._scope =
      namedTypes.Node.check(this.value) && isScope(this.value)
        ? new Scope(this, enclosing)
        : enclosing);
  }
  prune() {
    const parent = this.parent;
    this.replace();
    if (!parent) return null;
    const v = parent.value;
    if (
      (v.type === "VariableDeclaration" && !v.declarations.length) ||
      (v.type === "ExpressionStatement" && !v.expression)
    )
      return parent.prune();
    return parent;
  }
}

class Scope {
  constructor(path, parent) {
    this.path = path;
    this.node = path.value;
    this.parent = parent;
    this.depth = parent ? parent.depth + 1 : 0;
    this.isGlobal = !parent;
  }
  declares(name) {
    return Object.hasOwn(this.getBindings(), name);
  }
  lookup(name) {
    for (let s = this; s; s = s.parent) if (s.declares(name)) return s;
    return null;
  }
  getGlobalScope() {
    let s = this;
    while (s.parent) s = s.parent;
    return s;
  }
  getBindings() {
    this.scan();
    return this._bindings;
  }
  scan(force = false) {
    if (this._bindings && !force) return;
    const bindings = Object.create(null);
    function bind(p) {
      switch (p.value?.type) {
        case "Identifier":
          (bindings[p.value.name] ??= []).push(p);
          break;
        case "AssignmentPattern":
          bind(p.get("left"));
          break;
        case "RestElement":
        case "RestProperty":
          bind(p.get("argument"));
          break;
        case "ArrayPattern":
          p.get("elements").each(bind);
          break;
        case "ObjectPattern":
          p.get("properties").each((x) =>
            bind(x.value.value ? x.get("value") : x),
          );
          break;
      }
    }
    function collect(p) {
      const n = p.value;
      if (Array.isArray(n)) {
        p.each(collect);
        return;
      }
      if (!namedTypes.Node.check(n)) return;
      if (n.type === "ImportDeclaration") {
        p.get("specifiers").each((s) => bind(s.get("local")));
        return;
      }
      if (
        n.type === "FunctionDeclaration" ||
        n.type === "ClassDeclaration" ||
        n.type === "VariableDeclarator"
      )
        bind(p.get("id"));
      if (isScope(n)) return;
      for (const key of getFieldNames(n))
        if (n[key] && typeof n[key] === "object") collect(p.get(key));
    }
    const p = this.path;
    if (this.node.params) p.get("params").each(bind);
    if (this.node.type === "CatchClause") bind(p.get("param"));
    if (this.node.type === "FunctionExpression") bind(p.get("id"));
    collect(p.get("body"));
    this._bindings = bindings;
  }
}
module.exports = { Path, NodePath };
