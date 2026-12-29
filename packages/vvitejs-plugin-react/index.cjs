"use strict";
const { readFileSync } = require("node:fs");
const path = require("node:path");

const endpoint = "/@react-refresh";
const preambleId = "vvitejs-plugin-react/preamble";
let runtime;
const preambleCode = 'import "__BASE__@react-refresh";';
const defaults = /\.[tj]sx?(?:\?.*)?$/;
const vendor = /\/node_modules\//;
function patterns(spec) {
  if (Array.isArray(spec)) return spec.map(patterns);
  if (spec instanceof RegExp) return spec;
  if (typeof spec === "string") return spec + "{?*,}";
  throw new TypeError("Use glob or regular expression filters");
}
function react(opts = {}) {
  if (opts.compiler || opts.babel || opts.reactRefreshHost)
    throw new TypeError("This build supports local Oxc React transforms");
  const source = opts.jsxImportSource;
  const mode = opts.jsxRuntime ?? "automatic";
  if (mode !== "automatic" && mode !== "classic")
    throw new TypeError("Unknown JSX runtime");
  const include = patterns(opts.refreshInclude ?? opts.include ?? defaults);
  const exclude = patterns(opts.refreshExclude ?? opts.exclude ?? vendor);
  const jsx = source || "react";
  let enabled = false,
    base = "/",
    root = "";
  const config = {
    name: "vpm:react-jsx",
    enforce: "pre",
    config(user, env) {
      enabled =
        env.command === "serve" &&
        user.server?.hmr !== false &&
        process.env.NODE_ENV !== "production";
      return {
        oxc: {
          jsx: {
            runtime: mode,
            ...(mode === "automatic" ? { importSource: source } : {}),
            refresh: enabled,
          },
          jsxRefreshInclude: include,
          jsxRefreshExclude: exclude,
        },
        optimizeDeps: {
          include: [
            "react",
            "react-dom",
            jsx + "/jsx-dev-runtime",
            jsx + "/jsx-runtime",
          ],
          rolldownOptions:
            mode === "classic" ? {} : { transform: { jsx: { runtime: mode } } },
        },
      };
    },
    configResolved(resolved) {
      root = resolved.root;
      base = resolved.base;
      enabled =
        enabled && !resolved.isProduction && resolved.server.hmr !== false;
      if (resolved.oxc?.jsx && typeof resolved.oxc.jsx === "object")
        resolved.oxc.jsx.refresh = enabled;
    },
    resolveId(id) {
      if (id === preambleId) return "\0" + preambleId;
      if (enabled && id === endpoint) return endpoint;
    },
    load(id) {
      if (id === "\0" + preambleId)
        return enabled ? 'import "/@react-refresh";' : "export {};";
      if (enabled && id === endpoint)
        return (runtime ??= readFileSync(
          path.join(__dirname, "runtime.mjs"),
          "utf8",
        ));
    },
    transformIndexHtml: {
      order: "pre",
      handler() {
        if (!enabled) return;
        return [
          {
            tag: "script",
            attrs: { type: "module" },
            children: preambleCode.replace("__BASE__", base),
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
  const refresh = {
    name: "vpm:react-boundary",
    apply: "serve",
    enforce: "post",
    transform(code, id, options) {
      if (
        !enabled ||
        options?.ssr ||
        this?.environment?.config?.consumer === "server" ||
        id === endpoint ||
        id.startsWith("\0")
      )
        return;
      // Only Oxc emits these calls. The host applies its file filters to that
      // stage, so a matching import alone never makes a module a boundary.
      if (
        !/^[ \t]*(?:\$RefreshReg\$\(|var [\w$]+ = \$RefreshSig\$\(\))/m.test(
          code,
        )
      )
        return;
      const reset = /^\s*\/\/\s*@refresh\s+reset\s*$/m.test(code);
      const filename = JSON.stringify(
        path.relative(root, id).replaceAll("\\", "/"),
      );
      let name = "__vpmReact";
      while (code.includes(name)) name += "_";
      // Declarations are hoisted. All original lines and source offsets remain
      // unchanged. Snapshot exports after evaluation to detect incompatible edits.
      const footer = [
        "import * as " + name + ' from "/@react-refresh";',
        "function $RefreshReg$(type, key) { " +
          name +
          ".register(type, " +
          filename +
          ' + ":" + key); }',
        "function $RefreshSig$() { return " +
          name +
          ".signature(" +
          reset +
          "); }",
        "if (import.meta.hot) {",
        "  const before = import(/* @vite-ignore */ import.meta.url);",
        "  before.then(exports => " +
          name +
          ".exportsFor(" +
          filename +
          ", exports));",
        "  import.meta.hot.accept(async next => {",
        "    if (!next || !" +
          name +
          ".accept(" +
          filename +
          ", await before, next)) import.meta.hot.invalidate();",
        "  });",
        "}",
      ];
      return { code: code + "\n" + footer.join("\n") + "\n", map: null };
    },
  };
  return [config, refresh];
}
react.preambleCode = preambleCode;
module.exports = react;
module.exports.default = react;
