"use strict";
const parse = require("./parse.cjs"),
  { print } = require("./output.cjs");
const events = {
  root: "Root",
  rule: "Rule",
  atrule: "AtRule",
  decl: "Declaration",
  comment: "Comment",
};
class Result {
  constructor(processor, opts) {
    this.processor = processor;
    this.opts = opts;
    this.messages = [];
  }
  warn(text, options = {}) {
    const n = options.node;
    const start = n?.source?.start,
      end = n?.source?.end;
    const warning = {
      ...options,
      type: "warning",
      text,
      plugin: options.plugin || this.lastPlugin?.postcssPlugin,
      line: start?.line,
      column: start?.column,
      endLine: end?.line,
      endColumn: end && end.column + 1,
      toString() {
        return text;
      },
    };
    this.messages.push(warning);
    return warning;
  }
  warnings() {
    return this.messages.filter((m) => m.type === "warning");
  }
  toString() {
    return this.css;
  }
}
function* apply(result, list, name, node, helpers) {
  for (const plugin of list) {
    let fn = plugin[name];
    if (!fn) continue;
    result.lastPlugin = plugin;
    if (typeof fn === "function") yield fn.call(plugin, node, helpers);
    else {
      const key = node.type === "decl" ? node.prop : node.name;
      for (const match of ["*", key?.toLowerCase()]) {
        if (match && Object.hasOwn(fn, match)) yield fn[match](node, helpers);
      }
    }
  }
}
function* visit(result, list, node, helpers) {
  const name = events[node.type];
  yield* apply(result, list, name, node, helpers);
  if (node.type !== "root" && !node.parent) return;
  if (node.nodes)
    for (const child of node.nodes.slice())
      if (child.parent === node) yield* visit(result, list, child, helpers);
  if (node.type === "root" || node.parent)
    yield* apply(result, list, name + "Exit", node, helpers);
}
function* pipeline(result, css) {
  const { processor, opts } = result;
  if (opts.syntax || opts.parser || opts.stringifier)
    throw Error("This build accepts standard CSS only");
  const root = css?.type === "root" ? css : parse(css, opts);
  result.root = root;
  const postcss = require("./index.cjs");
  const helpers = { ...postcss, result, postcss };
  const list = processor.plugins.map((p) =>
    p.prepare ? { ...p, ...p.prepare(result) } : p,
  );
  // Imports must finish (including nested imports) before the URL pass.
  yield* apply(result, list, "Once", root, helpers);
  const visitors = list.filter((p) =>
    Object.keys(p).some((k) =>
      /^(Root|Declaration|Rule|AtRule|Comment)(Exit)?$/.test(k),
    ),
  );
  if (visitors.length) yield* visit(result, visitors, root, helpers);
  yield* apply(result, list, "OnceExit", root, helpers);
  Object.assign(result, print(root, opts));
  return result;
}

// Drive the same ordered stages for synchronous access and await. A pending
// stage is shared by every reader so an async import is executed only once.
class LazyResult {
  constructor(processor, css, opts) {
    this.result = new Result(processor, opts);
    this.steps = pipeline(this.result, css);
  }
  _advance() {
    try {
      for (let item = this.steps.next(); !item.done; item = this.steps.next()) {
        if (typeof item.value?.then === "function") {
          return Promise.resolve(item.value).then(() => this._advance());
        }
      }
      return this.result;
    } catch (error) {
      this.failure = error;
      throw error;
    }
  }
  _start() {
    if (this.failure) throw this.failure;
    if (this.outcome === undefined) this.outcome = this._advance();
    return this.outcome;
  }
  sync() {
    const value = this._start();
    if (value === this.result) return value;
    value.catch(() => {});
    throw Error("Use process(css).then(cb) to work with async plugins");
  }
  async async() {
    return this._start();
  }
  then(yes, no) {
    return this.async().then(yes, no);
  }
  catch(no) {
    return this.async().catch(no);
  }
  finally(fn) {
    return this.async().finally(fn);
  }
  get root() {
    return this.sync().root;
  }
  get css() {
    return this.sync().css;
  }
  get map() {
    return this.sync().map;
  }
  get messages() {
    return this.sync().messages;
  }
  get opts() {
    return this.result.opts;
  }
  get processor() {
    return this.result.processor;
  }
  warnings() {
    return this.sync().warnings();
  }
  toString() {
    return this.css;
  }
}
class Processor {
  constructor(plugins = []) {
    this.version = "8.5.35";
    this.plugins = [];
    for (const p of plugins) this.use(p);
  }
  use(plugin) {
    if (plugin?.postcss === true) plugin = plugin();
    if (Array.isArray(plugin?.plugins)) {
      for (const p of plugin.plugins) this.use(p);
      return this;
    }
    if (typeof plugin === "function")
      plugin = { Once: (root, { result }) => plugin(root, result) };
    if (!plugin?.postcssPlugin && !plugin?.Once)
      throw TypeError("Invalid PostCSS plugin");
    this.plugins.push(plugin);
    return this;
  }
  process(css, opts = {}) {
    return new LazyResult(this, css, opts);
  }
}
module.exports = { Processor, Result, LazyResult };
