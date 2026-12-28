"use strict";
const { declarePreset } = require("vbabel-helper-plugin-utils");
const { OptionValidator } = require("vbabel-helper-validator-option");
const typescript = require("vbabel-plugin-transform-typescript").default;
const commonjs = require("vbabel-plugin-transform-modules-commonjs").default;

const validator = new OptionValidator("vbabel-preset-typescript");

// Change only relative module specifiers. Declarations describe another
// file and are never themselves JavaScript output.
function outputName(source) {
  if (!source.startsWith("./") && !source.startsWith("../")) return source;
  const dot = source.lastIndexOf(".");
  const prefix = source.slice(0, dot);
  const ext = source.slice(dot + 1).toLowerCase();
  if (ext === "tsx") return prefix + ".js";
  if (ext !== "ts" && ext !== "cts" && ext !== "mts") return source;
  if (/\.d$/i.test(prefix) || (ext === "ts" && /\.d\.[^./]+$/i.test(prefix)))
    return source;
  return prefix + "." + ext.slice(0, -2) + "js";
}
function rewritePaths({ types: t }) {
  function rewrite(source, state) {
    if (source.isStringLiteral()) {
      source.node.value = outputName(source.node.value);
    } else {
      const helper = state.file.addHelper("tsRewriteRelativeImportExtensions");
      source.replaceWith(t.callExpression(helper, [source.node]));
    }
  }
  return {
    name: "vrewrite-relative-type-imports",
    visitor: {
      "ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration"(
        path,
        state,
      ) {
        if (path.node.source) rewrite(path.get("source"), state);
      },
      CallExpression(path, state) {
        if (t.isImport(path.node.callee))
          rewrite(path.get("arguments.0"), state);
      },
      ImportExpression(path, state) {
        rewrite(path.get("source"), state);
      },
    },
  };
}

function preset(api, options) {
  api.assertVersion(7);
  const flag = (name) =>
    validator.validateBooleanOption(name, options[name], false);
  const all = flag("allExtensions"),
    jsx = flag("isTSX"),
    ignore = flag("ignoreExtensions");
  const strict = flag("disallowAmbiguousJSXLike");
  validator.invariant(!jsx || all, "isTSX:true requires allExtensions:true");
  validator.invariant(
    !strict || all,
    "disallowAmbiguousJSXLike:true requires allExtensions:true",
  );
  const common = {
    allowDeclareFields: options.allowDeclareFields,
    allowNamespaces: options.allowNamespaces ?? true,
    jsxPragma: options.jsxPragma,
    jsxPragmaFrag: validator.validateStringOption(
      "jsxPragmaFrag",
      options.jsxPragmaFrag,
      "React.Fragment",
    ),
    onlyRemoveTypeImports: options.onlyRemoveTypeImports,
    optimizeConstEnums: flag("optimizeConstEnums"),
  };
  const typed = (isTSX, disallowAmbiguousJSXLike = false) => [
    typescript,
    { ...common, isTSX, disallowAmbiguousJSXLike },
  ];
  const plugins = flag("rewriteImportExtensions") ? [rewritePaths] : [];
  if (all || ignore)
    return { plugins, overrides: [{ plugins: [typed(jsx, strict)] }] };
  // Leave other filenames alone so mixed JS/TS projects keep their own
  // JavaScript grammar. CommonJS files can read top-level this.
  const overrides = [
    { test: /\.ts$/, plugins: [typed(false)] },
    { test: /\.tsx$/, plugins: [typed(true)] },
    { test: /\.mts$/, sourceType: "module", plugins: [typed(false, true)] },
    {
      test: /\.cts$/,
      sourceType: "unambiguous",
      plugins: [[commonjs, { allowTopLevelThis: true }], typed(false, true)],
    },
  ];
  return { plugins, overrides };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declarePreset(preset);
