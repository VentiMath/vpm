"use strict";
const { isIdentifierName } = require("vbabel-helper-validator-identifier");
const id = (name) => ({ type: "Identifier", name });
const literal = (value) => ({ type: "StringLiteral", value });
const call = (callee, arg) => ({
  type: "CallExpression",
  callee,
  arguments: [arg],
});
const key = (name) => (isIdentifierName(name) ? id(name) : literal(name));
const select = (object, name) => {
  const property = key(name);
  return {
    type: "MemberExpression",
    object,
    property,
    computed: property.type !== "Identifier",
  };
};
function isModule(path) {
  const mode = path.node.sourceType;
  if (mode === "module") return true;
  if (mode === "script" || mode === "commonjs") return false;
  throw new TypeError("Expected a program with a resolved source type");
}

function options(source, extra) {
  if (typeof source === "string") return { ...extra, importedSource: source };
  if (extra !== undefined)
    throw new TypeError("Supply one import options object");
  return source || {};
}
function valueImport(n) {
  return (
    n.type === "ImportDeclaration" &&
    n.importKind !== "type" &&
    n.importKind !== "typeof"
  );
}
function mergeable(entry, source, spec) {
  if (
    !valueImport(entry) ||
    entry.source.value !== source ||
    entry.phase ||
    entry.attributes?.length ||
    entry.assertions?.length
  )
    return false;
  if (!spec || !entry.specifiers.length) return true;
  return (
    spec.type !== "ImportNamespaceSpecifier" &&
    !entry.specifiers.some((s) => s.type === "ImportNamespaceSpecifier")
  );
}
function insert(program, nodes, opts) {
  const after = opts.importPosition === "after";
  const body = program.node.body;
  let index = 0;
  if (after) {
    for (let i = body.length - 1; i >= 0; i--)
      if (valueImport(body[i])) {
        index = i + 1;
        break;
      }
  } else {
    for (const n of nodes) n._blockHoist = opts.blockHoist ?? 3;
    while (
      index < body.length &&
      typeof body[index]._blockHoist === "number" &&
      body[index]._blockHoist > nodes[0]._blockHoist
    )
      index++;
  }
  const first = nodes[0];
  // Only merge single declarations. An interop initialization needs to stay
  // after its own import and ahead of all code that uses its result.
  if (nodes.length === 1 && first.type === "ImportDeclaration") {
    const spec = first.specifiers[0];
    const existing = after
      ? body.find((n) => mergeable(n, first.source.value, spec))
      : body[index] && mergeable(body[index], first.source.value, spec)
        ? body[index]
        : null;
    if (existing) {
      if (!spec) return;
      if (spec.type === "ImportDefaultSpecifier") {
        if (
          !existing.specifiers.some((n) => n.type === "ImportDefaultSpecifier")
        ) {
          existing.specifiers.unshift(spec);
          return;
        }
        spec.type = "ImportSpecifier";
        spec.imported = id("default");
      }
      existing.specifiers.push(spec);
      return;
    }
  }
  if (index === 0) program.unshiftContainer("body", nodes);
  else if (index === body.length) program.pushContainer("body", nodes);
  else program.get("body." + index).insertBefore(nodes);
}

class ImportInjector {
  constructor(path, source, extra) {
    this.program =
      path.node.type === "Program" ? path : path.scope.getProgramParent().path;
    this.options = options(source, extra);
  }
  addDefault(source, opts) {
    return this.addNamed("default", source, opts);
  }
  addNamespace(source, opts) {
    return this.#add(null, options(source, opts));
  }
  addSideEffect(source, opts) {
    return this.#add(undefined, options(source, opts));
  }
  addNamed(name, source, opts) {
    if (typeof name !== "string")
      throw new TypeError("Expected an import name");
    return this.#add(name, options(source, opts));
  }
  #add(name, overrides) {
    const p = this.program,
      o = { ...this.options, ...overrides };
    const {
      importedSource: source,
      importedType: type = "commonjs",
      importedInterop: style = "babel",
      importingInterop: host = "babel",
      ensureLiveReference: live = false,
    } = o;
    if (typeof source !== "string")
      throw new TypeError("Expected an import source");
    const module = isModule(p);
    if (!module && o.importPosition === "after")
      throw new Error("Imports can be appended only in modules");
    if (type !== "commonjs" && type !== "es6")
      throw new Error("Unknown imported type " + type);
    if (type === "es6" && !module)
      throw new Error("Cannot import an ES6 module from CommonJS");
    if (!["babel", "uncompiled", "compiled"].includes(style))
      throw new Error("Unknown importedInterop " + style);
    if (
      type === "commonjs" &&
      name === "default" &&
      style === "uncompiled" &&
      live
    )
      throw new Error("No live reference for commonjs default");
    const nodes = [];
    const uid = (hint) => p.scope.generateUidIdentifier(hint);
    const hint = o.nameHint || name || source;
    function declare(value, label = hint) {
      const local = uid(label);
      nodes.push({
        type: "VariableDeclaration",
        kind: "var",
        declarations: [{ type: "VariableDeclarator", id: local, init: value }],
      });
      return id(local.name);
    }
    function esm(importName, label = hint) {
      const specs = [];
      let local;
      if (importName !== undefined) {
        local = uid(label);
        if (importName === null)
          specs.push({ type: "ImportNamespaceSpecifier", local });
        else if (importName === "default")
          specs.push({ type: "ImportDefaultSpecifier", local });
        else
          specs.push({
            type: "ImportSpecifier",
            local,
            imported: key(importName),
          });
      }
      nodes.push({
        type: "ImportDeclaration",
        source: literal(source),
        specifiers: specs,
      });
      return local ? id(local.name) : null;
    }
    let result;
    if (module && (host !== "node" || type === "es6" || name === undefined)) {
      result = esm(
        type === "commonjs" && name === null && style === "uncompiled"
          ? "default"
          : name,
      );
    } else {
      const raw = module
        ? esm(
            "default",
            style === "babel"
              ? source + "$es6Default"
              : style === "uncompiled" && name === "default"
                ? hint
                : source,
          )
        : call(id("require"), literal(source));
      if (name === undefined) {
        nodes.push({ type: "ExpressionStatement", expression: raw });
        result = null;
      } else {
        const whole =
          name === null || (name === "default" && style === "uncompiled");
        const convert =
          style === "babel" && (name === null || name === "default");
        const value = convert
          ? call(
              p.hub.addHelper(
                name === null
                  ? "interopRequireWildcard"
                  : "interopRequireDefault",
              ),
              raw,
            )
          : raw;
        if (whole)
          result =
            module && !convert
              ? raw
              : declare(value, module ? o.nameHint || source : hint);
        else if (module && !convert) result = select(raw, name);
        else if (live)
          result = select(
            declare(value, convert ? o.nameHint || source : source),
            name,
          );
        else
          result = declare(
            select(value, name),
            module ? o.nameHint || source : hint,
          );
      }
    }
    insert(p, nodes, o);
    if (o.ensureNoContext && result?.type === "MemberExpression")
      return {
        type: "SequenceExpression",
        expressions: [{ type: "NumericLiteral", value: 0 }, result],
      };
    return result;
  }
}
exports.ImportInjector = ImportInjector;
exports.isModule = isModule;
exports.addNamed = (path, name, source, opts) =>
  new ImportInjector(path, source, opts).addNamed(name);
exports.addNamespace = (path, source, opts) =>
  new ImportInjector(path, source, opts).addNamespace();
exports.addDefault = (path, source, opts) =>
  new ImportInjector(path, source, opts).addDefault();
exports.addSideEffect = (path, source, opts) =>
  new ImportInjector(path, source, opts).addSideEffect();
