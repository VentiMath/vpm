"use strict";
const { id, str, call, arrow, zero, member } = require("./ast.cjs");

function ensureStatementsHoisted(statements) {
  for (const statement of statements) statement._blockHoist = 3;
}
function getModuleName(file, options = {}) {
  const moduleId = options.moduleId ?? file.moduleId;
  if (!(options.moduleIds ?? file.moduleIds ?? moduleId != null)) return null;
  const getId = options.getModuleId ?? file.getModuleId;
  if (moduleId && !getId) return moduleId;
  let name = file.filenameRelative ?? file.filename ?? "";
  const prefix = options.moduleRoot ?? file.moduleRoot ?? file.sourceRoot;
  if (file.sourceRoot && name.startsWith(file.sourceRoot + "/"))
    name = name.slice(file.sourceRoot.length + 1);
  name = ((prefix ? prefix + "/" : "") + name)
    .replaceAll("\\", "/")
    .replace(/\.[^./]+$/, "");
  return getId?.(name) || name;
}
function wrapInterop(path, load, mode) {
  if (mode === "none" || mode === "node-default") return null;
  if (mode !== "default" && mode !== "namespace" && mode !== "node-namespace")
    throw new Error("Unknown module interop " + mode);
  const helper = path.hub.addHelper(
    mode === "default" ? "interopRequireDefault" : "interopRequireWildcard",
  );
  return mode === "node-namespace"
    ? call(helper, load, { type: "BooleanLiteral", value: true })
    : call(helper, load);
}
function rewriteThis(program) {
  program.traverse({
    ThisExpression(path) {
      // Methods provide a new this for their bodies, but their computed keys
      // are evaluated in the surrounding scope. Arrows inherit this.
      for (
        let child = path;
        child.parentPath && child.parentPath !== program;
        child = child.parentPath
      ) {
        const outer = child.parentPath;
        if (child.key === "key" || child.listKey === "decorators") continue;
        if (
          (outer.isFunction() && !outer.isArrowFunctionExpression()) ||
          outer.isClassProperty() ||
          outer.isClassPrivateProperty() ||
          outer.isStaticBlock()
        )
          return;
      }
      path.replaceWith(zero());
    },
  });
}
function asText(value) {
  if (value.type === "StringLiteral" || value.type === "TemplateLiteral")
    return value;
  const blank = (tail) => ({
    type: "TemplateElement",
    value: { raw: "", cooked: "" },
    tail,
  });
  return {
    type: "TemplateLiteral",
    expressions: [value],
    quasis: [blank(false), blank(true)],
  };
}
function getDynamicImportSource(node) {
  return asText(
    node.type === "ImportExpression" ? node.source : node.arguments[0],
  );
}
function buildDynamicImport(node, defer, wrapToPromise, build) {
  const input =
    node.type === "ImportExpression" ? node.source : node.arguments[0];
  const fixed =
    input.type === "StringLiteral" ||
    (input.type === "TemplateLiteral" && !input.expressions.length);
  const resolved = (...args) => call(member("Promise", "resolve"), ...args);
  if (fixed) {
    const out = build(input);
    return defer ? call(member(resolved(), "then"), arrow([], out)) : out;
  }
  // Evaluate the source in its original scope before queuing the loader.
  const spec = () => id("specifier");
  let body;
  if (defer || wrapToPromise) {
    const converted = {
      type: "NewExpression",
      callee: id("Promise"),
      arguments: [arrow([id("resolve")], call(id("resolve"), asText(spec())))],
    };
    body = defer
      ? call(member(converted, "then"), arrow([spec()], build(spec())))
      : {
          ...converted,
          arguments: [
            arrow([id("resolve")], call(id("resolve"), build(asText(spec())))),
          ],
        };
  } else body = build(asText(spec()));
  return call(arrow([spec()], body), input);
}
module.exports = {
  getModuleName,
  ensureStatementsHoisted,
  wrapInterop,
  rewriteThis,
  getDynamicImportSource,
  buildDynamicImport,
};
