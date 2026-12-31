"use strict";
const callOrReturn = (value, ...args) =>
  typeof value === "function" ? value(...args) : value;
function mergeAttributes(...sources) {
  const out = {};
  for (const source of sources)
    for (const [key, value] of Object.entries(source || {})) {
      if (key === "class" && out.class && value)
        out.class = [...new Set((out.class + " " + value).split(/\s+/))].join(
          " ",
        );
      else if (key === "style" && out.style && value)
        out.style = out.style.replace(/;\s*$/, "") + "; " + value;
      else if (key !== "__proto__") out[key] = value;
    }
  return out;
}
function getExtensionField(ext, key, context = {}) {
  for (let at = ext; at; at = at.parent) {
    if (!Object.hasOwn(at.config, key)) continue;
    const v = at.config[key];
    if (typeof v !== "function") return v;
    return v.bind({
      ...context,
      parent: getExtensionField(at.parent, key, context),
    });
  }
}
function field(ext, key, ctx, ...args) {
  return callOrReturn(getExtensionField(ext, key, ctx), ...args);
}
class Extension {
  static create(config) {
    return new this(callOrReturn(config));
  }
  constructor(config, parent = null, options) {
    this.config = config;
    this.parent = parent;
    this.name = config.name ?? parent?.name;
    this.type =
      this instanceof Node
        ? "node"
        : this instanceof Mark
          ? "mark"
          : "extension";
    this._options =
      options ?? field(this, "addOptions", { name: this.name }) ?? {};
    this.storage =
      field(this, "addStorage", { name: this.name, options: this.options }) ??
      {};
  }
  get options() {
    return this._options;
  }
  configure(overrides = {}) {
    const options = { ...this.options, ...overrides };
    for (const k of Object.keys(overrides))
      if (
        overrides[k]?.constructor === Object &&
        this.options[k]?.constructor === Object
      )
        options[k] = { ...this.options[k], ...overrides[k] };
    return new this.constructor(this.config, this.parent, options);
  }
  extend(extra = {}) {
    return new this.constructor(extra, this);
  }
}
class Node extends Extension {}
class Mark extends Extension {}
function resolve(roots, editor) {
  const extensions = [];
  function add(ext) {
    const child = ext.configure();
    extensions.push(child);
    for (const sub of field(child, "addExtensions", context(child, editor)) ||
      [])
      add(sub);
  }
  for (const item of roots) add(item);
  const priorities = new Map(
    extensions.map((e) => [e, field(e, "priority", context(e, editor)) ?? 100]),
  );
  return extensions.sort((a, b) => priorities.get(b) - priorities.get(a));
}
function context(e, editor) {
  return {
    name: e.name,
    options: e.options,
    storage: e.storage,
    editor,
    type: editor?.schema?.[e.type + "s"]?.[e.name],
  };
}
function renderAttrs(defs, attrs) {
  const out = [];
  for (const [key, spec] of Object.entries(defs)) {
    if (spec.rendered === false) continue;
    out.push(spec.renderHTML ? spec.renderHTML(attrs) : { [key]: attrs[key] });
  }
  return mergeAttributes(...out);
}
function parse(rule, defs) {
  if (!rule.tag) return rule;
  return {
    ...rule,
    getAttrs: (el) => {
      const base = rule.getAttrs?.(el) ?? rule.attrs;
      if (base === false) return false;
      const attrs = { ...base };
      for (const [k, spec] of Object.entries(defs)) {
        let v;
        if (spec.parseHTML) v = spec.parseHTML(el);
        else if (el.hasAttribute(k)) {
          v = el.getAttribute(k);
          if (typeof spec.default === "number" && Number.isFinite(Number(v)))
            v = Number(v);
          if (typeof spec.default === "boolean") v = v === "true";
        }
        if (v != null) attrs[k] = v;
      }
      return attrs;
    },
  };
}
function assemble(model, extensions, editor) {
  const nodes = Object.create(null),
    marks = Object.create(null),
    attributes = new Map();
  let topNode;
  const global = extensions.flatMap(
    (e) => field(e, "addGlobalAttributes", context(e, editor)) || [],
  );
  for (const e of extensions) {
    if (e.type === "extension") continue;
    const ctx = context(e, editor),
      read = (key, ...args) => field(e, key, ctx, ...args);
    const defs = Object.assign(
      {},
      ...global
        .filter((g) => g.types.includes(e.name))
        .map((g) => g.attributes),
      read("addAttributes"),
    );
    attributes.set(e, defs);
    const spec = {};
    if (read("topNode")) topNode = e.name;
    for (const k of (e.type === "mark"
      ? "inclusive excludes group spanning code"
      : "content marks group inline atom selectable draggable code whitespace defining isolating linebreakReplacement"
    ).split(" ")) {
      const value = read(k);
      if (value !== undefined) spec[k] = value;
    }
    for (const other of extensions)
      Object.assign(
        spec,
        field(
          other,
          e.type === "mark" ? "extendMarkSchema" : "extendNodeSchema",
          context(other, editor),
          e,
        ),
      );
    if (Object.keys(defs).length)
      spec.attrs = Object.fromEntries(
        Object.entries(defs).map(([k, v]) => [
          k,
          v.isRequired && !Object.hasOwn(v, "default")
            ? {}
            : { default: callOrReturn(v.default) ?? null },
        ]),
      );
    const rules = read("parseHTML");
    if (rules) spec.parseDOM = rules.map((rule) => parse(rule, defs));
    const render = getExtensionField(e, "renderHTML", ctx);
    if (render)
      spec.toDOM = (node, inline) =>
        render({
          [e.type]: node,
          HTMLAttributes: renderAttrs(defs, node.attrs),
          inline,
        });
    const text = getExtensionField(e, "renderText", ctx);
    if (text) spec.toText = text;
    (e.type === "node" ? nodes : marks)[e.name] = spec;
  }
  return { schema: new model.Schema({ nodes, marks, topNode }), attributes };
}
module.exports = {
  Extension,
  Mark,
  Node,
  callOrReturn,
  mergeAttributes,
  getExtensionField,
  field,
  context,
  resolve,
  renderAttrs,
  assemble,
};
