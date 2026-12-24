"use strict";
const path = require("node:path");

class CssSyntaxError extends Error {
  constructor(reason, line, column, source, file, plugin) {
    super(
      (plugin ? plugin + ": " : "") +
        (file || "<css input>") +
        ":" +
        line +
        ":" +
        column +
        ": " +
        reason,
    );
    this.name = "CssSyntaxError";
    Object.assign(this, { reason, line, column, source, file, plugin });
  }
}
class Input {
  constructor(css, options = {}) {
    this.hasBOM = css.charCodeAt(0) === 0xfeff;
    this.css = this.hasBOM ? css.slice(1) : css;
    if (options.from) this.file = path.resolve(options.from);
    this.from = this.file || "<css input>";
    this.lines = [0];
    for (
      let i = this.css.indexOf("\n");
      i !== -1;
      i = this.css.indexOf("\n", i + 1)
    )
      this.lines.push(i + 1);
  }
  position(offset) {
    let lo = 0,
      hi = this.lines.length;
    while (lo + 1 < hi) {
      const m = (lo + hi) >>> 1;
      if (this.lines[m] > offset) hi = m;
      else lo = m;
    }
    return { offset, line: lo + 1, column: offset - this.lines[lo] + 1 };
  }
  error(reason, where, plugin) {
    const { line, column } =
      typeof where === "number" ? this.position(where) : where;
    return new CssSyntaxError(
      reason,
      line,
      column,
      this.css,
      this.file,
      plugin,
    );
  }
}

class Node {
  constructor(init = {}) {
    this.raws = {};
    Object.assign(this, init);
  }
  root() {
    let p = this;
    while (p.parent) p = p.parent;
    return p;
  }
  prev() {
    return this.parent?.nodes[this.parent.index(this) - 1];
  }
  next() {
    return this.parent?.nodes[this.parent.index(this) + 1];
  }
  remove() {
    this.parent?.removeChild(this);
    return this;
  }
  replaceWith(...nodes) {
    if (this.parent) {
      this.parent.insertBefore(this, nodes);
      this.remove();
    }
    return this;
  }
  assign(values) {
    return Object.assign(this, values);
  }
  clone(overrides = {}) {
    const { nodes, parent, raws, ...rest } = this;
    const copy = new this.constructor({
      ...rest,
      raws: { ...raws },
      ...overrides,
    });
    if (nodes && !overrides.nodes) {
      copy.nodes = [];
      for (const child of nodes) copy.append(child.clone());
    }
    return copy;
  }
  cloneBefore(overrides) {
    const n = this.clone(overrides);
    this.parent?.insertBefore(this, n);
    return n;
  }
  cloneAfter(overrides) {
    const n = this.clone(overrides);
    this.parent?.insertAfter(this, n);
    return n;
  }
  toString() {
    return require("./output.cjs").print(this).css;
  }
  error(reason, opts = {}) {
    if (!this.source)
      return new CssSyntaxError(
        reason,
        1,
        1,
        undefined,
        undefined,
        opts.plugin,
      );
    const { input, start } = this.source;
    return input.error(reason, start.offset + (opts.index || 0), opts.plugin);
  }
  warn(result, text, opts) {
    return result.warn(text, { ...opts, node: this });
  }
}

class Container extends Node {
  constructor(values = {}) {
    const { nodes, ...props } = values;
    super(props);
    if (nodes) {
      this.nodes = [];
      this.append(nodes);
    }
  }
  get first() {
    return this.nodes?.[0];
  }
  get last() {
    return this.nodes?.at(-1);
  }
  index(n) {
    return typeof n === "number" ? n : this.nodes.indexOf(n);
  }
  some(fn) {
    return this.nodes?.some(fn) ?? false;
  }
  every(fn) {
    return this.nodes?.every(fn) ?? true;
  }
  each(fn) {
    if (!this.nodes) return;
    // Snapshot siblings so removing the current node never skips its successor.
    const old = this.nodes.slice();
    for (let i = 0; i < old.length; i++)
      if (old[i].parent === this && fn(old[i], i) === false) return false;
  }
  walk(fn) {
    return this.each((node, i) => {
      if (fn(node, i) === false) return false;
      if (node.parent === this && node.nodes) return node.walk(fn);
    });
  }
  walkDecls(filter, fn) {
    return select(this, "decl", "prop", filter, fn);
  }
  walkRules(filter, fn) {
    return select(this, "rule", "selector", filter, fn);
  }
  walkAtRules(filter, fn) {
    return select(this, "atrule", "name", filter, fn);
  }
  walkComments(fn) {
    return select(this, "comment", "text", fn);
  }
  removeAll() {
    for (const n of this.nodes || []) n.parent = undefined;
    this.nodes = [];
    return this;
  }
  removeChild(item) {
    const i = this.index(item);
    if (i >= 0 && i < this.nodes.length)
      this.nodes.splice(i, 1)[0].parent = undefined;
    return this;
  }
  _insert(target, after, items) {
    this.nodes ??= [];
    const pending = [];
    const collect = (item) => {
      if (Array.isArray(item)) {
        for (const n of item.slice()) collect(n);
        return;
      }
      if (typeof item === "string") {
        collect(require("./parse.cjs")(item).nodes);
        return;
      }
      if (item?.type === "root") {
        if (item === this) throw Error("Cannot insert a root into itself");
        collect(item.nodes);
        return;
      }
      const n = item instanceof Node ? item : create(item);
      for (let p = this; p; p = p.parent)
        if (p === n) throw Error("Cyclic CSS tree");
      if (n !== target) pending.push(n);
    };
    collect(items);
    if (target && this.index(target) < 0)
      throw Error("Unknown insertion point");
    for (const node of pending) node.remove();
    const at = target
      ? this.index(target) + Number(after)
      : after
        ? this.nodes.length
        : 0;
    for (let i = 0; i < pending.length; i++) {
      pending[i].parent = this;
      if (at + i === this.nodes.length) this.nodes.push(pending[i]);
      else this.nodes.splice(at + i, 0, pending[i]);
    }
    return this;
  }
  append(...items) {
    return this._insert(null, true, items);
  }
  prepend(...items) {
    return this._insert(null, false, items);
  }
  insertBefore(ref, item) {
    return this._insert(this.nodes[this.index(ref)], false, item);
  }
  insertAfter(ref, item) {
    return this._insert(this.nodes[this.index(ref)], true, item);
  }
}
function select(root, type, key, test, callback) {
  if (typeof test === "function") {
    callback = test;
    test = null;
  }
  return root.walk((n, i) => {
    if (n.type !== type) return;
    if (test instanceof RegExp) {
      test.lastIndex = 0;
      if (!test.test(n[key])) return;
    } else if (test != null && test !== n[key]) return;
    return callback(n, i);
  });
}
class Root extends Container {
  constructor(init) {
    super(init);
    this.type = "root";
    this.nodes ??= [];
  }
}
class Rule extends Container {
  constructor(init) {
    super(init);
    this.type = "rule";
    this.nodes ??= [];
  }
}
class AtRule extends Container {
  constructor(init) {
    super(init);
    this.type = "atrule";
    this.params ??= "";
  }
}
class Declaration extends Node {
  constructor(init) {
    super(init);
    this.type = "decl";
    this.value = String(this.value ?? "");
  }
}
class Comment extends Node {
  constructor(init) {
    super(init);
    this.type = "comment";
  }
}
function create(d) {
  if (d?.prop != null) return new Declaration(d);
  if (d?.selector != null) return new Rule(d);
  if (d?.name != null) return new AtRule(d);
  if (d?.text != null) return new Comment(d);
  throw TypeError("Expected a CSS node");
}
module.exports = {
  Node,
  Input,
  Container,
  Root,
  Rule,
  AtRule,
  Declaration,
  Comment,
  CssSyntaxError,
};
