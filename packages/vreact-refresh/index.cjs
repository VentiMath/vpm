"use strict";
const { hook, signature } = require("./hooks.cjs");
const component = (name) => typeof name === "string" && /^[A-Z]/.test(name);
const isBody = (p) => p.isFunctionExpression() || p.isArrowFunctionExpression();
function usedAsElement(scope, name) {
  const refs = scope.getBinding(name)?.referencePaths || [];
  return refs.some((ref) => {
    const p = ref.parentPath;
    if (p.isJSXOpeningElement()) return true;
    if (!p.isCallExpression() || p.node.arguments[0] !== ref.node) return false;
    const c = p.node.callee;
    return ["jsx", "jsxs", "jsxDEV", "createElement"].includes(
      c.name || c.property?.name,
    );
  });
}

// Identify wrapper chains without evaluating an initializer twice. Keep a
// distinct family for each component passed into memo, forwardRef or an HOC.
function chain(expr, name) {
  const inner = [];
  let path = expr;
  while (path.isCallExpression()) {
    const callee = path.get("callee");
    if (
      !(callee.isIdentifier() || callee.isMemberExpression()) ||
      !path.node.arguments.length
    )
      return;
    if (callee.isIdentifier({ name: "require" })) return;
    name += "$" + callee.getSource();
    path = path.get("arguments.0");
    if (path.isIdentifier())
      return component(path.node.name) ? inner : undefined;
    inner.push({ path, name });
  }
  if (
    !isBody(path) ||
    (path.isArrowFunctionExpression() &&
      path.get("body").isArrowFunctionExpression())
  )
    return;
  return inner;
}
function families(program, add) {
  for (const item of program.get("body")) {
    const exported = item.isExportDefaultDeclaration();
    const part =
      exported || item.isExportNamedDeclaration()
        ? item.get("declaration")
        : item;
    if (!part?.node) continue;
    if (part.isFunctionDeclaration()) {
      const name = part.node.id?.name;
      if (component(name) && part.node.body) add(name, null);
      continue;
    }
    let name, init;
    if (part.isVariableDeclaration() && part.node.declarations.length === 1) {
      const decl = part.get("declarations.0");
      name = decl.node.id.name;
      if (!component(name) || !decl.node.init) continue;
      init = decl.get("init");
    } else if (exported && part.isCallExpression()) {
      name = "%default%";
      init = part;
    } else continue;
    const list = chain(init, name);
    if (list) {
      for (let i = list.length - 1; i >= 0; i--)
        add(list[i].name, list[i].path);
      add(name, name === "%default%" ? init : null);
    } else if (
      (init.isTaggedTemplateExpression() ||
        (init.isCallExpression() &&
          !init.get("callee").isImport() &&
          !init.get("callee").isIdentifier({ name: "require" }))) &&
      usedAsElement(program.scope, name)
    ) {
      add(name, null);
    }
  }
}

function transform(t, program, state, opts) {
  const wraps = new Map(),
    registrations = [],
    declarations = new Map();
  const ref = (value) => t.identifier(value);
  const call = (id, args = []) => t.callExpression(t.cloneNode(id), args);
  const statement = (id, args) => t.expressionStatement(call(id, args));
  const reg = ref(opts.refreshReg ?? "$RefreshReg$"),
    factory = ref(opts.refreshSig ?? "$RefreshSig$");
  const reset = state.file.ast.comments?.some((comment) =>
    comment.value.includes("@refresh reset"),
  );
  function temporary(scope, hint, init) {
    const id = scope.scope.generateUidIdentifier(hint);
    if (!declarations.has(scope)) declarations.set(scope, []);
    declarations.get(scope).push(t.variableDeclarator(t.cloneNode(id), init));
    return id;
  }
  function decorate(p) {
    if (!wraps.has(p)) wraps.set(p, {});
    return wraps.get(p);
  }
  families(program, (label, path) => {
    const id = path ? temporary(program, "family", null) : ref(label);
    if (path) decorate(path).capture = id;
    registrations.push(statement(reg, [id, t.stringLiteral(label)]));
  });
  for (const [fn, calls] of state.calls) {
    const id = fn.node.id;
    if (fn.isFunctionDeclaration() && !id) continue;
    const owner = fn.getFunctionParent() || program;
    const record = temporary(owner, "track", call(factory));
    const args = signature(t, fn, calls, reset, opts.emitFullSignatures);
    fn.ensureBlock();
    fn.get("body").unshiftContainer("body", statement(record));
    const binding = fn.isFunctionDeclaration()
      ? id
      : fn.parentPath.isVariableDeclarator()
        ? fn.parentPath.node.id
        : null;
    if (t.isIdentifier(binding)) {
      fn.getStatementParent().insertAfter(
        statement(record, args(t.cloneNode(binding))),
      );
    } else {
      // A signature belongs to the actual function and to wrappers around it.
      // Keep the return value and evaluation order of the original expression.
      let p = fn;
      do {
        decorate(p).sign = (value) => call(record, args(value));
        if (
          !p.parentPath.isCallExpression() ||
          p.parentPath.node.arguments[0] !== p.node
        )
          break;
        p = p.parentPath;
      } while (true);
    }
  }
  for (const [scope, vars] of declarations) {
    const body =
      scope === program ? program : (scope.ensureBlock(), scope.get("body"));
    body.unshiftContainer("body", t.variableDeclaration("var", vars));
  }
  // Rewrite from the inside out so an outer capture also sees the signed
  // arguments. Keeping the original source nodes preserves Babel locations.
  const order = Array.from(wraps.keys()).sort(
    (a, b) => b.getAncestry().length - a.getAncestry().length,
  );
  for (const path of order) {
    const { sign, capture } = wraps.get(path);
    const value = sign ? sign(path.node) : path.node;
    path.replaceWith(
      capture
        ? t.assignmentExpression("=", t.cloneNode(capture), value)
        : value,
    );
  }
  if (registrations.length) program.pushContainer("body", registrations);
}
function refresh(api, opts = {}) {
  if (!opts.skipEnvCheck && api.env() !== "development")
    throw new Error("Fast Refresh requires the development environment");
  const t = api.types;
  for (const option of [opts.refreshReg, opts.refreshSig]) {
    if (option !== undefined && !t.isValidIdentifier(option))
      throw new TypeError("Expected an identifier for the refresh callback");
  }
  return {
    name: "vreact-refresh",
    pre() {
      this.calls = new Map();
    },
    visitor: {
      CallExpression(path, state) {
        const item = hook(path, state.file.code);
        if (!item) return;
        const fn = path.getFunctionParent();
        if (!fn || !(isBody(fn) || fn.isFunctionDeclaration())) return;
        if (!state.calls.has(fn)) state.calls.set(fn, []);
        state.calls.get(fn).push(item);
      },
      Program: {
        exit(program, state) {
          transform(t, program, state, opts);
        },
      },
    },
  };
}
module.exports = refresh;
