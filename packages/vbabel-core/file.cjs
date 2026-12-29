"use strict";
const { Hub, NodePath } = require("vbabel-traverse");
const helpers = require("vbabel-helpers");
const t = require("vbabel-types");
const { satisfies } = require("vsemver");
const { codeFrameColumns } = require("vbabel-code-frame");
class File {
  constructor(opts, { code, ast, inputMap }) {
    this.opts = opts;
    this.code = code;
    this.ast = ast;
    this.inputMap = inputMap;
    this.metadata = {};
    this.data = new Map();
    this.declarations = Object.create(null);
    this.hub = Object.assign(new Hub(), {
      file: this,
      getCode: () => this.code,
      getScope: () => this.scope,
      addHelper: (name) => this.addHelper(name),
      buildError: (node, message, E) =>
        this.buildCodeFrameError(node, message, E),
    });
    this.path = NodePath.get({
      hub: this.hub,
      parent: ast,
      key: "program",
    }).setContext();
    this.scope = this.path.scope;
  }
  get shebang() {
    return this.ast.program.interpreter?.value ?? "";
  }
  set shebang(value) {
    this.ast.program.interpreter = value ? t.interpreterDirective(value) : null;
  }
  get(key) {
    return this.data.get(key);
  }
  set(key, value) {
    this.data.set(key, value);
  }
  has(key) {
    return this.data.has(key);
  }
  buildCodeFrameError(node, message, E = SyntaxError) {
    const pos = node?.loc?.start;
    if (pos)
      message +=
        "\n" +
        codeFrameColumns(this.code, {
          start: { line: pos.line, column: pos.column + 1 },
        });
    return new E(message);
  }
  availableHelper(name, range) {
    if (!helpers.list.includes(name)) return false;
    return (
      !range ||
      satisfies(range, ">=" + helpers.minVersion(name) + " <9") ||
      satisfies(require("./package.json").version, range)
    );
  }
  addHelper(name) {
    if (this.declarations[name]) return t.cloneNode(this.declarations[name]);
    const custom = this.get("helperGenerator")?.(name);
    if (custom) return custom;
    const dependencies = helpers.getDependencies(name);
    const id = this.scope.generateUidIdentifier(name);
    const refs = new Map(dependencies.map((dep) => [dep, this.addHelper(dep)]));
    const { nodes, globals } = helpers.get(
      name,
      (dep) => refs.get(dep),
      id.name,
      Object.keys(this.scope.getAllBindings()),
    );
    for (const name of globals)
      if (this.scope.hasOwnBinding(name)) this.scope.rename(name);
    for (const n of nodes) n._blockHoist = 3;
    // Preserve script directives even when the input parser stores them in body.
    const body = this.path.node.body;
    let after = 0;
    while (
      t.isExpressionStatement(body[after]) &&
      t.isStringLiteral(body[after].expression)
    )
      after++;
    const added = after
      ? this.path.get("body." + (after - 1)).insertAfter(nodes)
      : this.path.unshiftContainer("body", nodes);
    for (const path of added) this.scope.registerDeclaration(path);
    this.declarations[name] = id;
    return t.cloneNode(id);
  }
}
class Pass {
  constructor(file, plugin, async) {
    this.file = file;
    this.key = plugin.key;
    this.opts = plugin.options;
    this.filename = file.opts.filename;
    this.cwd = file.opts.cwd;
    this.isAsync = async;
    this.store = new Map();
  }
  get(key) {
    return this.store.get(key);
  }
  set(key, value) {
    this.store.set(key, value);
  }
  addHelper(name) {
    return this.file.addHelper(name);
  }
  availableHelper(...args) {
    return this.file.availableHelper(...args);
  }
  buildCodeFrameError(...args) {
    return this.file.buildCodeFrameError(...args);
  }
}
module.exports = { File, Pass };
