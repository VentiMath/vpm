"use strict";
const rewrite = require("vbabel-helper-member-expression-to-functions").default;
const optimise = require("vbabel-helper-optimise-call-expression").default;
const pure = require("vbabel-helper-annotate-as-pure").default;
function buildCheckInRHS(rhs, file, knownObject) {
  if (knownObject || !file.availableHelper?.("checkInRHS")) return rhs;
  return {
    type: "CallExpression",
    callee: file.addHelper("checkInRHS"),
    arguments: [rhs],
  };
}
function preparePrivate(t, path, file, options, items, prelude) {
  const fields = new Map();
  const clone = (n) => t.cloneNode(n);
  const runtime = (helper, ...args) =>
    t.callExpression(file.addHelper(helper), args);
  const dot = (obj, key) => t.memberExpression(obj, t.identifier(key));
  for (const item of items) {
    const name = item.node.key.id.name;
    const token = path.scope.generateUidIdentifier(name);
    const init = options.propertyKeys
      ? runtime("classPrivateFieldLooseKey", t.stringLiteral(name))
      : t.newExpression(t.identifier("WeakMap"), []);
    pure(init);
    prelude.push(
      t.variableDeclaration("let", [t.variableDeclarator(clone(token), init)]),
    );
    fields.set(name, { token, method: item.isClassPrivateMethod() });
  }
  const record = (p) => fields.get(p.node.property.id.name);
  // A nested class may redeclare just a subset of the surrounding names.
  function visible(p) {
    const name = p.node.id.name;
    if (!fields.has(name)) return false;
    for (
      let owner = p.parentPath;
      owner && owner !== path;
      owner = owner.parentPath
    ) {
      if (
        owner.isClass() &&
        owner.node.body.body.some(
          (n) => t.isPrivateName(n.key) && n.key.id.name === name,
        )
      )
        return false;
    }
    return true;
  }
  const handlers = {
    memoise(p, count) {
      const obj = p.node.object;
      const temp = p.scope.maybeGenerateMemoised(obj);
      if (temp) this.memoiser.set(obj, temp, count);
    },
    receiver(p) {
      const obj = p.node.object;
      return this.memoiser.has(obj) ? this.memoiser.get(obj) : clone(obj);
    },
    get(p) {
      const { token } = record(p);
      const obj = this.receiver(p);
      if (options.propertyKeys)
        return t.memberExpression(
          runtime("classPrivateFieldLooseBase", obj, clone(token)),
          clone(token),
          true,
        );
      return runtime("classPrivateFieldGet2", clone(token), obj);
    },
    set(p, value) {
      const { token, method } = record(p);
      // Assignment always fails for a method. Evaluate the receiver and
      // RHS first, even if the receiver would fail a private brand check.
      if (method)
        return t.sequenceExpression([
          this.receiver(p),
          value,
          runtime(
            "readOnlyError",
            t.stringLiteral("#" + p.node.property.id.name),
          ),
        ]);
      return runtime(
        "classPrivateFieldSet2",
        clone(token),
        this.receiver(p),
        value,
      );
    },
    boundGet(p) {
      this.memoise(p, 1);
      return t.callExpression(dot(this.get(p), "bind"), [this.receiver(p)]);
    },
    invoke(p, args, optional) {
      if (options.propertyKeys)
        return optional
          ? t.optionalCallExpression(this.get(p), args, true)
          : t.callExpression(this.get(p), args);
      this.memoise(p, 1);
      return optimise(this.get(p), this.receiver(p), args, optional);
    },
    call(p, args) {
      return this.invoke(p, args, false);
    },
    optionalCall(p, args) {
      return this.invoke(p, args, true);
    },
    destructureSet(p) {
      if (options.propertyKeys) return this.get(p);
      const { token, method } = record(p);
      if (method)
        throw p.buildCodeFrameError("Cannot destructure into a private method");
      return dot(
        runtime(
          "toSetter",
          file.addHelper("classPrivateFieldSet2"),
          t.arrayExpression([clone(token), this.receiver(p)]),
        ),
        "_",
      );
    },
    delete(p) {
      throw p.buildCodeFrameError("Cannot delete a private field");
    },
  };
  if (options.propertyKeys) handlers.simpleSet = handlers.get;
  rewrite(
    path.get("body"),
    {
      PrivateName(p) {
        const parent = p.parentPath;
        if (p.key === "key" || !visible(p)) return;
        if (parent.isBinaryExpression({ operator: "in" }) && p.key === "left") {
          const { token } = fields.get(p.node.id.name);
          const rhs = buildCheckInRHS(parent.node.right, file, false);
          const test = options.propertyKeys
            ? t.callExpression(
                dot(
                  dot(
                    dot(t.identifier("Object"), "prototype"),
                    "hasOwnProperty",
                  ),
                  "call",
                ),
                [rhs, clone(token)],
              )
            : t.callExpression(dot(clone(token), "has"), [rhs]);
          parent.replaceWith(test);
        } else if (p.key === "property") {
          // Loose fields have an assignable property. A method never does.
          const state =
            this.simpleSet && record(parent).method
              ? { ...this, simpleSet: undefined }
              : this;
          state.handle(parent, options.noDocumentAll);
        }
      },
    },
    handlers,
  );
  return (node, target, initial) => {
    const { token, method } = fields.get(node.key.id.name);
    if (!options.propertyKeys)
      return runtime(
        "classPrivateFieldInitSpec",
        target,
        clone(token),
        initial,
      );
    const entries = [t.objectProperty(t.identifier("value"), initial)];
    if (!method)
      entries.push(
        t.objectProperty(t.identifier("writable"), t.booleanLiteral(true)),
      );
    return t.callExpression(dot(t.identifier("Object"), "defineProperty"), [
      target,
      clone(token),
      t.objectExpression(entries),
    ]);
  };
}
module.exports = { preparePrivate, buildCheckInRHS };
