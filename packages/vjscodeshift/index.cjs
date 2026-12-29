"use strict";
const printer = require("vrecast");
const types = printer.types;
const { NodePath } = types;
const grammars = new Map();
function parserFor(name) {
  if (name && typeof name.parse === "function") return name;
  if (grammars.has(name)) return grammars.get(name);
  let plugins;
  switch (name) {
    case "babel":
      plugins = ["estree", "jsx"];
      break;
    case "tsx":
      plugins = ["typescript", "jsx"];
      break;
    case "ts":
      plugins = ["typescript"];
      break;
    default:
      throw new RangeError("Unsupported parser: " + String(name));
  }
  const config = {
    plugins: ["decorators-legacy", ...plugins],
    tokens: true,
    sourceType: "module",
    allowReturnOutsideFunction: true,
    allowImportExportEverywhere: true,
  };
  const parser = {
    parse(source) {
      return require("@babel/parser").parse(source, config);
    },
  };
  grammars.set(name, parser);
  return parser;
}
function match(value, filter) {
  if (value === filter) return true;
  if (typeof filter === "function") return Boolean(filter(value));
  if (
    value === null ||
    typeof value !== "object" ||
    filter === null ||
    typeof filter !== "object"
  )
    return false;
  for (const key of Object.keys(filter)) {
    if (!Object.hasOwn(value, key) || !match(value[key], filter[key]))
      return false;
  }
  return true;
}
class Collection {
  constructor(selection, roots = selection) {
    this.selection = selection;
    this.roots = roots;
  }
  get length() {
    return this.selection.length;
  }
  size() {
    return this.length;
  }
  paths() {
    return this.selection.slice();
  }
  nodes() {
    return this.selection.map((p) => p.node);
  }
  get(...keys) {
    return this.selection[0]?.get(...keys);
  }
  at(index) {
    const path = this.selection.at(index);
    return new Collection(path ? [path] : [], this.roots);
  }
  forEach(fn) {
    this.selection.forEach(fn);
    return this;
  }
  filter(fn) {
    return new Collection(this.selection.filter(fn), this.roots);
  }
  find(kind, filter) {
    if (!kind || typeof kind.check !== "function")
      throw TypeError("Expected a named AST type");
    const result = [];
    const method = "visit" + String(kind);
    const visitor = {
      [method](path) {
        if (
          path !== start &&
          (filter === undefined || match(path.node, filter))
        )
          result.push(path);
        this.traverse(path);
      },
    };
    let start;
    for (start of this.selection) types.visit(start, visitor);
    return new Collection(result, this.roots);
  }
  replaceWith(value) {
    return this.forEach((path, i) => {
      const next = typeof value === "function" ? value(path, i) : value;
      if (!next) throw TypeError("A replacement must be a syntax node");
      path.replace(...(Array.isArray(next) ? next : [next]));
    });
  }
  remove() {
    return this.forEach((p) => p.prune());
  }
  insertBefore(value) {
    return this.forEach((p, i) =>
      p.insertBefore(typeof value === "function" ? value(p, i) : value),
    );
  }
  insertAfter(value) {
    return this.forEach((p, i) =>
      p.insertAfter(typeof value === "function" ? value(p, i) : value),
    );
  }
  toSource(options) {
    const render = (p) => printer.print(p, options).code;
    return this.roots.length === 1
      ? render(this.roots[0])
      : this.roots.map(render);
  }
}
function withParser(choice) {
  const defaultParser = parserFor(choice);
  function query(input, options = {}) {
    if (input instanceof Collection) return input;
    if (typeof input === "string") {
      const tree = printer.parse(input, {
        ...options,
        parser: options.parser ? parserFor(options.parser) : defaultParser,
      });
      return new Collection([new NodePath(tree)]);
    }
    const items = Array.isArray(input) ? input : [input];
    return new Collection(
      items.map((n) => {
        if (n instanceof NodePath) return n;
        if (!n || typeof n.type !== "string")
          throw new TypeError("Expected source, syntax node or node path");
        return new NodePath(n);
      }),
    );
  }
  return Object.assign(query, types.namedTypes, types.builders, {
    types,
    withParser,
    match,
  });
}
module.exports = withParser("babel");
