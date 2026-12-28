"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
const modules = require("vbabel-helper-module-transforms");

// Hooks belong to a single compilation, including when Babel reuses a plugin.
const registry = new WeakMap();
function defineCommonJSHook(file, hook) {
  if (!registry.has(file)) registry.set(file, []);
  registry.get(file).push(hook);
}
function lazyTest(option) {
  if (typeof option === "function") return option;
  if (option === true) return (source) => !source.startsWith(".");
  if (option === false || option === undefined) return null;
  if (
    Array.isArray(option) &&
    option.every((name) => typeof name === "string")
  ) {
    const names = new Set(option);
    return (source) => names.has(source);
  }
  throw new TypeError(
    "lazy expects a boolean, a list of module names or a function",
  );
}

// Install the cached result only after both require and interop succeed.
// A throwing loader must be called again on the next read.
function deferred(t, name, load) {
  const ref = () => t.identifier(name);
  const result = () => t.identifier("value");
  const save = t.variableDeclaration("const", [
    t.variableDeclarator(result(), load),
  ]);
  const reuse = t.arrowFunctionExpression([], result());
  return t.functionDeclaration(
    ref(),
    [],
    t.blockStatement([
      save,
      t.expressionStatement(t.assignmentExpression("=", ref(), reuse)),
      t.returnStatement(result()),
    ]),
  );
}

function wrappers(t, file, lazy) {
  const hooks = registry.get(file);
  function getWrapperPayload(source, info, statements) {
    // A default import from the target of export * also needs named properties.
    if (info.reexportAll && info.interop === "default")
      info.interop = "namespace";
    if (info.reexportAll && info.interop === "node-default")
      info.interop = "node-namespace";
    if (hooks)
      for (const hook of hooks) {
        const payload = hook.getWrapperPayload?.(source, info, statements);
        if (payload != null) return { hook, payload };
      }
    if (!lazy || info.reexportAll || modules.isSideEffectImport(info))
      return null;
    if (
      statements.some(
        (s) => s.type === "ImportDeclaration" && !s.specifiers.length,
      )
    )
      return null;
    return lazy(source) ? { lazy: true } : null;
  }
  function wrapReference(ref, wrapper) {
    return wrapper.lazy
      ? t.callExpression(ref, [])
      : wrapper.hook.wrapReference?.(ref, wrapper.payload);
  }
  return { getWrapperPayload, wrapReference };
}
function dependency(t, path, source, info) {
  const load = t.callExpression(t.identifier("require"), [
    t.stringLiteral(source),
  ]);
  if (modules.isSideEffectImport(info)) return t.expressionStatement(load);
  const wrapper = info.wrap;
  if (wrapper?.lazy && !info.referenced) return null;
  const init = modules.wrapInterop(path, load, info.interop) ?? load;
  if (wrapper?.lazy) return deferred(t, info.name, init);
  if (wrapper) {
    const stmt = wrapper.hook.buildRequireWrapper?.(
      info.name,
      init,
      wrapper.payload,
      info.referenced,
    );
    if (stmt === false) return null;
    if (stmt) return stmt;
  }
  return t.variableDeclaration("var", [
    t.variableDeclarator(t.identifier(info.name), init),
  ]);
}

function isolate(t, program) {
  const unavailable = (p) =>
    (p.isIdentifier({ name: "exports" }) ||
      p.isIdentifier({ name: "module" })) &&
    !p.scope.getBinding(p.node.name);
  function fail(name) {
    const message = t.stringLiteral(
      "CommonJS " + name + " is unavailable in an ES module",
    );
    return t.callExpression(
      t.arrowFunctionExpression(
        [],
        t.blockStatement([
          t.throwStatement(t.newExpression(t.identifier("Error"), [message])),
        ]),
      ),
      [],
    );
  }
  program.traverse({
    ReferencedIdentifier(p) {
      if (unavailable(p)) p.replaceWith(fail(p.node.name));
    },
    AssignmentExpression(p) {
      const left = p.get("left");
      if (unavailable(left)) {
        const error = fail(left.node.name);
        p.replaceWith(
          p.node.operator === "="
            ? t.sequenceExpression([p.node.right, error])
            : error,
        );
      }
    },
    UpdateExpression(p) {
      if (unavailable(p.get("argument")))
        p.replaceWith(fail(p.node.argument.name));
    },
  });
}

function lower(t, path, file, opts, lazy) {
  if (!modules.isModule(path)) return;
  for (const name of [
    "require",
    "exports",
    "module",
    "__dirname",
    "__filename",
  ]) {
    if (path.scope.hasOwnBinding(name)) path.scope.rename(name);
  }
  if (opts.allowCommonJSExports === false) isolate(t, path);
  const policy = wrappers(t, file, lazy);
  const { headers, meta } = modules.rewriteModuleStatementsAndPrepareHeader(
    path,
    {
      ...opts,
      ...policy,
      filename: file.opts.filename,
      esNamespaceOnly: file.opts.filename?.endsWith(".mjs")
        ? opts.mjsStrictNamespace
        : opts.strictNamespace,
    },
  );
  for (const [source, info] of meta.source) {
    const statement = dependency(t, path, source, info);
    if (statement) {
      statement.loc = info.loc;
      headers.push(statement);
    }
    headers.push(
      ...modules.buildNamespaceInitStatements(
        meta,
        info,
        opts.constantReexports,
        policy.wrapReference,
      ),
    );
  }
  modules.ensureStatementsHoisted(headers);
  for (const inserted of path.unshiftContainer("body", headers)) {
    if (inserted.isVariableDeclaration())
      path.scope.registerDeclaration(inserted);
  }
}

function protect(path, name) {
  for (let scope = path.scope; scope; scope = scope.parent)
    if (scope.hasOwnBinding(name)) scope.rename(name);
}
const plugin = declare((api, options) => {
  api.assertVersion(7);
  const t = api.types,
    lazy = lazyTest(options.lazy);
  const { importInterop } = options;
  if (
    importInterop !== undefined &&
    typeof importInterop !== "function" &&
    !["node", "babel", "none"].includes(importInterop)
  )
    throw new TypeError("Invalid importInterop setting");
  const opts = {
    allowTopLevelThis: options.allowTopLevelThis,
    allowCommonJSExports: options.allowCommonJSExports,
    strict: options.strict,
    strictMode: options.strictMode,
    noInterop: options.noInterop,
    importInterop,
    strictNamespace: options.strictNamespace ?? false,
    mjsStrictNamespace: options.mjsStrictNamespace ?? true,
    constantReexports:
      api.assumption("constantReexports") ?? options.loose ?? false,
    enumerableModuleMeta:
      api.assumption("enumerableModuleMeta") ?? options.loose ?? false,
  };
  function dynamic(path, state) {
    if (!state.file.get("@babel/plugin-proposal-dynamic-import")) return;
    protect(path, "require");
    protect(path, "Promise");
    path.replaceWith(
      modules.buildDynamicImport(path.node, true, true, (source) => {
        const load = t.callExpression(t.identifier("require"), [source]);
        return opts.noInterop
          ? load
          : modules.wrapInterop(path, load, "namespace");
      }),
    );
  }
  return {
    name: "transform-modules-commonjs",
    pre(file) {
      file.set("@babel/plugin-transform-modules-*", "commonjs");
    },
    visitor: {
      Program: {
        exit(path, state) {
          lower(t, path, state.file, opts, lazy);
        },
      },
      CallExpression(path, state) {
        if (path.node.callee.type === "Import") dynamic(path, state);
      },
      ImportExpression: dynamic,
    },
  };
});
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = plugin;
exports.defineCommonJSHook = defineCommonJSHook;
