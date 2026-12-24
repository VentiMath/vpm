"use strict";
const { createRequire } = require("node:module"),
  path = require("node:path");
const babel = require("@babel/core");
const local = process.env.VPM_LEAF_INSTALL;
const candidate = local
  ? createRequire(path.resolve(local, "package.json"))("vreact-refresh/babel")
  : require("../../packages/vreact-refresh/index.cjs");
const site = require("react-refresh/babel"),
  current = require("refresh-current/babel");
function transform(plugin, code, options = {}, emit = false) {
  return babel.transformSync(code, {
    configFile: false,
    babelrc: false,
    filename: "demo.tsx",
    envName: "development",
    parserOpts: { plugins: ["typescript", "jsx", "importAttributes"] },
    plugins: [[plugin, options]],
    ast: true,
    code: emit,
  });
}
// Compare the callback protocol, ignoring temporary identifier spelling,
// whitespace, and declaration placement in the generated program.
function observe(ast, reg = "$RefreshReg$", sig = "$RefreshSig$") {
  const handles = new Set(),
    families = [],
    hooks = [];
  const t = babel.types;
  t.traverseFast(ast, (n) => {
    if (t.isVariableDeclarator(n) && n.init?.callee?.name === sig)
      handles.add(n.id.name);
  });
  t.traverseFast(ast, (n) => {
    if (!t.isCallExpression(n)) return;
    if (n.callee.name === reg) families.push(n.arguments[1].value);
    if (!handles.has(n.callee.name) || !n.arguments.length) return;
    const names = [];
    if (n.arguments[3])
      t.traverseFast(n.arguments[3], (child) => {
        if (t.isIdentifier(child)) names.push(child.name);
      });
    hooks.push([n.arguments[1].value, n.arguments[2]?.value ?? false, names]);
  });
  return {
    families: families.sort(),
    signatures: hooks.sort(),
    handles: handles.size,
  };
}
module.exports = { candidate, current, site, transform, observe };
