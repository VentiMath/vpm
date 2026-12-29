"use strict";
const t = require("vbabel-types");
const legacy = /^[$_A-Z0-9]+$/;
function configure(base, opts) {
  if (opts == null) return base;
  if (typeof opts !== "object" || Array.isArray(opts))
    throw TypeError("Expected template options");
  const merged = { ...base, ...opts };
  const {
    placeholderPattern: pattern,
    placeholderWhitelist: names,
    syntacticPlaceholders: syntax,
    preserveComments: comments,
  } = merged;
  if (pattern != null && pattern !== false && !(pattern instanceof RegExp))
    throw TypeError("Expected a regular expression or false");
  if (names != null && !(names instanceof Set))
    throw TypeError("Expected a set of placeholder names");
  if (syntax != null && typeof syntax !== "boolean")
    throw TypeError("Expected a boolean for syntacticPlaceholders");
  if (comments != null && typeof comments !== "boolean")
    throw TypeError("Expected a boolean for preserveComments");
  if (syntax && (pattern != null || names != null))
    throw TypeError(
      "Choose either explicit placeholders or a legacy name filter",
    );
  return merged;
}
function parse(parser, mode, source, options) {
  const {
    placeholderPattern,
    placeholderWhitelist,
    syntacticPlaceholders,
    preserveComments,
    plugins = [],
    ...rest
  } = options;
  // Keep directives as statements outside program mode and preserve the
  // 23-character offset expected by the caller for retained comment locations.
  const code =
    mode === "program"
      ? source
      : mode === "expression"
        ? "(\n" + source + "\n)"
        : "/* VPM parse start */;\n" + source;
  const settings = {
    sourceType: "module",
    allowReturnOutsideFunction: true,
    allowSuperOutsideMethod: true,
    allowNewTargetOutsideFunction: true,
    allowUndeclaredExports: true,
    ...rest,
    plugins:
      syntacticPlaceholders === false ||
      plugins.some((p) => (Array.isArray(p) ? p[0] : p) === "placeholders")
        ? plugins
        : [...plugins, "placeholders"],
  };
  let program;
  try {
    program = parser.parse(code, settings).program;
  } catch (err) {
    if (err.loc) {
      const { codeFrameColumns } = require("vbabel-code-frame");
      err.message +=
        "\n" +
        codeFrameColumns(code, {
          start: { line: err.loc.line, column: err.loc.column + 1 },
        });
    }
    throw err;
  }
  if (mode === "expression") {
    if (program.body.length !== 1 || !t.isExpressionStatement(program.body[0]))
      throw SyntaxError("Expected one expression");
  } else if (mode !== "program") program.body.shift();
  t.traverseFast(program, (node) => {
    node.loc = undefined;
    if (!preserveComments) for (const k of t.COMMENT_KEYS) delete node[k];
  });
  return t.cloneNode(program);
}
function result(mode, program) {
  const body = program.body;
  switch (mode) {
    case "program":
      return program;
    case "expression":
      return body[0].expression;
    case "statements":
      return body;
    case "statement":
      if (body.length !== 1) throw Error("Expected exactly one statement");
      return body[0];
    default:
      return body.length > 1 ? body : body[0];
  }
}
// A substitution site is an address relative to the program. Never retain a
// reference into a previous output tree, even for repeated tagged calls.
function sites(program, mode, opts, injected, immediate) {
  const explicit = [],
    ordinary = [];
  const pattern = opts.placeholderPattern ?? legacy;
  const regex =
    pattern && new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));
  t.traverse(program, (n, ancestors) => {
    const edge = ancestors.at(-1);
    if (!edge || t.isPlaceholder(edge.node)) return;
    const syntactic = t.isPlaceholder(n);
    const string =
      t.isStringLiteral(n) || (syntactic && n.expectedNode === "StringLiteral");
    const name = syntactic
      ? n.name.name
      : string
        ? n.value
        : t.isIdentifier(n) || t.isJSXIdentifier(n)
          ? n.name
          : null;
    if (name == null) return;
    const tag = injected.has(name);
    if (
      !syntactic &&
      !tag &&
      (immediate ||
        opts.syntacticPlaceholders ||
        !(opts.placeholderWhitelist?.has(name) || (regex && regex.test(name))))
    )
      return;
    if (
      syntactic &&
      (immediate ||
        opts.placeholderPattern != null ||
        opts.placeholderWhitelist != null)
    )
      throw Error("Unexpected syntactic placeholder " + name);
    let route = ancestors,
      kind = "node";
    if (string) kind = "string";
    else if (
      syntactic &&
      (n.expectedNode === "Statement" || n.expectedNode === "BlockStatement")
    )
      kind = "statement";
    else if (
      !syntactic &&
      t.isExpressionStatement(edge.node) &&
      !(mode === "expression" && ancestors.length === 2)
    ) {
      route = ancestors.slice(0, -1);
      kind = "statement";
    } else if (
      edge.index != null &&
      (edge.key === "params" || edge.key === "arguments")
    )
      kind = "list";
    const { key, index } = route.at(-1);
    const path = [];
    for (const step of route.slice(0, -1)) {
      path.push(step.key);
      if (step.index != null) path.push(step.index);
    }
    (syntactic ? explicit : ordinary).push({
      name,
      path,
      key,
      index,
      kind,
      tag,
    });
  });
  if (explicit.length) {
    if (ordinary.some((x) => x.tag))
      throw Error("Cannot combine interpolations with explicit placeholders");
    return explicit;
  }
  return ordinary;
}
function insert(tree, site, value) {
  const { key, index, kind } = site;
  let owner = tree;
  for (const part of site.path) owner = owner[part];
  if (kind === "string") {
    if (typeof value === "string") value = t.stringLiteral(value);
    if (!t.isStringLiteral(value))
      throw TypeError("Expected a string substitution");
  } else if (kind === "statement") {
    if (index == null && Array.isArray(value)) value = t.blockStatement(value);
    else if (value == null && index == null) value = t.emptyStatement();
    else if (value != null && !Array.isArray(value) && !t.isStatement(value))
      value = t.expressionStatement(
        typeof value === "string" ? t.identifier(value) : value,
      );
  } else {
    if (Array.isArray(value) && kind !== "list")
      throw TypeError("Expected a single expression");
    if (typeof value === "string") value = t.identifier(value);
  }
  if (index == null) {
    t.validate(owner, key, value);
    owner[key] = value;
  } else {
    const list = owner[key];
    if (Array.isArray(value)) list.splice(index, 1, ...value);
    else if (value == null && (kind === "statement" || kind === "list"))
      list.splice(index, 1);
    else list[index] = value;
    t.validate(owner, key, list);
  }
}
function compile(parser, mode, source, opts, slots, immediate) {
  const tree = parse(parser, mode, source, opts);
  const edits = sites(tree, mode, opts, new Set(slots), immediate);
  const keys = new Set(edits.map((e) => e.name));
  for (const slot of slots)
    if (!keys.has(slot)) throw Error("Interpolation must occupy a syntax node");
  const seen = new Set();
  for (const site of edits) {
    site.duplicate = seen.has(site.name);
    seen.add(site.name);
  }
  // Insert from the end so expanding one argument never shifts a pending address.
  edits.reverse();
  return (values, args) => {
    const map = Object.create(null);
    if (Array.isArray(values))
      values.forEach((v, i) => {
        map["$" + i] = v;
      });
    else if (values != null) {
      if (typeof values !== "object")
        throw TypeError("Expected a substitution object or array");
      for (const k of Object.keys(values)) map[k] = values[k];
    }
    slots.forEach((k, i) => {
      if (Object.hasOwn(map, k)) throw Error("Conflicting substitution " + k);
      map[k] = args[i];
    });
    for (const name of Object.keys(map))
      if (!keys.has(name)) throw Error("Unknown substitution " + name);
    const output = t.cloneNode(tree);
    for (const edit of edits) {
      const name = edit.name;
      if (values != null && !Object.hasOwn(map, name))
        throw Error("No substitution given for " + name);
      let value = Object.hasOwn(map, name) ? map[name] : null;
      if (edit.duplicate && value && typeof value === "object")
        value = Array.isArray(value)
          ? value.map((n) => t.cloneNode(n))
          : t.cloneNode(value);
      try {
        insert(output, edit, value);
      } catch (e) {
        e.message = "Placeholder " + name + ": " + e.message;
        throw e;
      }
    }
    return result(mode, output);
  };
}
function format(parser, mode, defaults) {
  const cache = new WeakMap(),
    instant = new WeakMap();
  function tagged(parts, args, immediate) {
    const templates = immediate ? instant : cache;
    let build = templates.get(parts);
    if (!build) {
      let marker = "$VPM_";
      while (parts.some((part) => part.includes(marker))) marker += "_";
      const slots = [];
      let source = parts[0];
      for (let i = 1; i < parts.length; i++) {
        const slot = marker + (i - 1);
        slots.push(slot);
        source += slot + parts[i];
      }
      build = compile(parser, mode, source, defaults, slots, immediate);
      templates.set(parts, build);
    }
    return immediate ? build(null, args) : (values) => build(values, args);
  }
  function template(input, ...args) {
    if (Array.isArray(input)) return tagged(input, args, false);
    if (typeof input !== "string")
      return format(parser, mode, configure(defaults, input));
    const opts = configure(defaults, args[0]);
    let build;
    return (values) => {
      build ??= compile(parser, mode, input, opts, [], false);
      return build(values);
    };
  }
  template.ast = (input, ...args) => {
    if (Array.isArray(input)) return tagged(input, args, true);
    if (typeof input !== "string")
      throw TypeError("Expected a template string");
    const tree = parse(parser, mode, input, configure(defaults, args[0]));
    t.traverseFast(tree, (n) => {
      if (t.isPlaceholder(n))
        throw Error("Unexpected syntactic placeholder " + n.name.name);
    });
    return result(mode, tree);
  };
  return template;
}
function createTemplate(parser) {
  if (!parser || typeof parser.parse !== "function")
    throw TypeError("Expected a parser with parse()");
  const standard = format(parser, "smart", {});
  for (const mode of [
    "expression",
    "statement",
    "statements",
    "smart",
    "program",
  ])
    standard[mode] = format(parser, mode, {});
  return standard;
}
const main = createTemplate({
  parse: (source, opts) => require("@babel/parser").parse(source, opts),
});
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = main;
exports.createTemplate = createTemplate;
for (const mode of [
  "expression",
  "statement",
  "statements",
  "smart",
  "program",
])
  exports[mode] = main[mode];
