"use strict";
const {
  default: ReplaceSupers,
  environmentVisitor,
} = require("vbabel-helper-replace-supers");
const { injectInitialization } = require("./initialize.cjs");
const { preparePrivate } = require("./private.cjs");
function transform(path, file, t, config, fieldsEnabled, methodsEnabled) {
  const body = path.get("body.body");
  const props = [],
    privates = [];
  let constructor,
    hasMethods = false,
    hasBlocks = false;
  for (const item of body) {
    const n = item.node;
    if (item.isClassMethod({ kind: "constructor" })) {
      constructor = item;
      continue;
    }
    if (item.isStaticBlock()) {
      hasBlocks = true;
      continue;
    }
    if (item.isClassPrivateMethod()) hasMethods = true;
    else if (!item.isClassProperty() && !item.isClassPrivateProperty())
      continue;
    props.push(item);
    if (t.isPrivateName(n.key)) privates.push(item);
  }
  if (!fieldsEnabled && !hasMethods) return;
  if (hasBlocks)
    throw path.buildCodeFrameError("Static class blocks are not enabled");
  if (!props.length) return;
  if (hasMethods && !methodsEnabled)
    throw path.buildCodeFrameError("Class private methods are not enabled");
  if (
    path.node.decorators?.length ||
    props.some((p) => p.node.decorators?.length)
  )
    throw path.buildCodeFrameError("Lower decorators before class fields");
  for (const prop of props) {
    if (prop.node.declare || prop.node.abstract)
      throw prop.buildCodeFrameError(
        "Lower TypeScript declarations before class fields",
      );
    if (prop.isClassPrivateMethod() && prop.node.kind !== "method")
      throw prop.buildCodeFrameError("Private accessors are not supported");
  }
  const expression = path.isClassExpression();
  const outer = path.scope.parent;
  const anchor = path.parentPath.isExportDeclaration() ? path.parentPath : path;
  const prelude = [],
    after = [],
    instance = [],
    instanceMethods = [],
    staticMethods = [];
  const clone = (n) => t.cloneNode(n);
  const uid = (name) => outer.generateUidIdentifier(name);
  const decl = (id, value) =>
    t.variableDeclaration("let", [t.variableDeclarator(clone(id), value)]);
  const emit = t.expressionStatement;
  const helper = (name, ...args) =>
    t.callExpression(file.addHelper(name), args);
  const isDynamic = (n) =>
    n.computed && !t.isStringLiteral(n.key) && !t.isNumericLiteral(n.key);
  // Computed keys, including method keys, run together in class definition
  // order. Initializers can run much later and on many different instances.
  if (props.some((p) => isDynamic(p.node))) {
    if (path.node.superClass) {
      const parent = uid("parent");
      prelude.push(decl(parent, path.node.superClass));
      path.node.superClass = clone(parent);
    }
    for (const item of body) {
      if (!isDynamic(item.node)) continue;
      const saved = uid("key");
      prelude.push(decl(saved, helper("toPropertyKey", item.node.key)));
      item.node.key = clone(saved);
    }
  }
  if (privates.length) {
    for (const builtin of ["WeakMap", "Object"]) {
      const shadow = path.scope.getBinding(builtin);
      if (shadow) shadow.scope.rename(builtin);
    }
  }
  const initPrivate = privates.length
    ? preparePrivate(t, path, file, config, privates, prelude)
    : null;
  const needsHome = props.some(
    (p) => p.node.static || p.isClassPrivateMethod(),
  );
  if (expression && needsHome && !path.node.id) path.ensureFunctionName?.();
  if (!expression && needsHome && !path.node.id) path.node.id = uid("Class");
  const name = path.node.id;
  const classRef = expression && needsHome ? uid(name?.name || "Class") : name;
  let alias;
  function home() {
    if (expression) return clone(classRef);
    alias ??= uid(name.name);
    return clone(alias);
  }
  let base = path.node.superClass;
  function parent() {
    if (!base) return undefined;
    if (!t.isIdentifier(base)) {
      const saved = uid("parent");
      prelude.push(decl(saved, base));
      path.node.superClass = clone(saved);
      base = saved;
    }
    return clone(base);
  }
  const references = new Set();
  const binding = name && path.scope.getBinding(name.name);
  for (const item of props) {
    const node = item.node;
    const method = item.isClassPrivateMethod();
    if (node.static || method) {
      new ReplaceSupers({
        methodPath: item,
        file,
        constantSuper: config.constantSuper,
        refToPreserve: name,
        getSuperRef: parent,
        getObjectRef() {
          return node.static
            ? home()
            : t.memberExpression(home(), t.identifier("prototype"));
        },
      }).replace();
    }
    if (!method && !node.static) {
      // A nested function has its own receiver but can still close over a
      // reference that a parameter of the constructor would capture.
      item.traverse({
        ReferencedIdentifier(p) {
          const key = p.node.name;
          if (p.scope.getBinding(key) === path.scope.getBinding(key))
            references.add(key);
        },
      });
    }
    if (!method) {
      item.traverse({
        ...environmentVisitor,
        ThisExpression(p) {
          if (node.static) p.replaceWith(home());
        },
        MetaProperty(p) {
          if (t.isIdentifier(p.node.meta, { name: "new" }))
            p.replaceWith(p.scope.buildUndefinedNode());
        },
      });
    }
    if (name && (node.static || method)) {
      item.traverse({
        ReferencedIdentifier(p) {
          if (
            p.node.name === name.name &&
            p.scope.getBinding(name.name) === binding
          )
            p.replaceWith(home());
        },
      });
    }
  }
  for (const item of props) {
    const n = item.node;
    const target = n.static ? clone(classRef) : t.thisExpression();
    let value = n.value ?? path.scope.buildUndefinedNode();
    if (item.isClassPrivateMethod()) {
      const fn = uid(n.key.id.name);
      // A detached private method is still strict, has a #name and cannot
      // be constructed. Extract a real method so all three hold in scripts
      // too, including methods with defaults or destructured parameters.
      const key = t.stringLiteral("#" + n.key.id.name);
      const member = t.classMethod(
        "method",
        clone(key),
        n.params,
        n.body,
        false,
        true,
        n.generator,
        n.async,
      );
      const owner = t.classExpression(null, null, t.classBody([member]));
      const method = t.memberExpression(owner, key, true);
      prelude.push(decl(fn, method));
      (n.static ? staticMethods : instanceMethods).push(
        emit(initPrivate(n, target, clone(fn))),
      );
      continue;
    }
    let write;
    if (t.isPrivateName(n.key)) write = initPrivate(n, target, value);
    else {
      const key =
        n.computed || !t.isIdentifier(n.key)
          ? n.key
          : t.stringLiteral(n.key.name);
      const reserved =
        n.static &&
        (n.computed || key.value === "name" || key.value === "length");
      if (config.setPublic && !reserved && key.value !== "__proto__") {
        const dest = t.memberExpression(
          target,
          n.key,
          n.computed || !t.isIdentifier(n.key),
        );
        write = t.assignmentExpression("=", dest, value);
        // Computed keys have already been coerced. Avoid the inherited
        // prototype setter without bypassing ordinary setters in loose mode.
        if (isDynamic(n)) {
          write = t.conditionalExpression(
            t.binaryExpression("===", clone(key), t.stringLiteral("__proto__")),
            helper("defineProperty", clone(target), clone(key), clone(value)),
            write,
          );
        }
      } else write = helper("defineProperty", target, key, value);
    }
    const statement = emit(write);
    if (n.leadingComments) statement.leadingComments = n.leadingComments;
    (n.static ? after : instance).push(statement);
  }
  // Adjacent nodes can share one comment. Transfer it only once so a
  // removed field does not move the comment onto an unrelated method.
  const moved = new Set(props.flatMap((p) => p.node.leadingComments ?? []));
  for (const item of props) {
    item.node.leadingComments = null;
    if (item.node.trailingComments)
      item.node.trailingComments = item.node.trailingComments.filter(
        (c) => !moved.has(c),
      );
  }
  injectInitialization(
    path,
    constructor,
    [...instanceMethods, ...instance],
    undefined,
    false,
    references,
  );
  for (const item of props) item.remove();
  const tail = [...staticMethods, ...after];
  if (expression) {
    if (!prelude.length && !tail.length) return;
    // Storage must be fresh on every evaluation of a class expression.
    if (needsHome) prelude.push(decl(classRef, path.node));
    const result = needsHome ? clone(classRef) : path.node;
    const factory = t.arrowFunctionExpression(
      [],
      t.blockStatement([...prelude, ...tail, t.returnStatement(result)]),
    );
    path.replaceWith(t.callExpression(factory, []));
  } else {
    if (alias) {
      outer.push({ id: clone(alias) });
      tail.unshift(
        emit(t.assignmentExpression("=", clone(alias), clone(name))),
      );
    }
    if (prelude.length) anchor.insertBefore(prelude);
    if (tail.length) anchor.insertAfter(tail);
  }
}
module.exports = { transform };
