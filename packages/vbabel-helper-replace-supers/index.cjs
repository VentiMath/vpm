"use strict";
const members = require("vbabel-helper-member-expression-to-functions").default;
const optimise = require("vbabel-helper-optimise-call-expression").default;
const self = () => ({ type: "ThisExpression" });
const id = (name) => ({ type: "Identifier", name });
const num = (value) => ({ type: "NumericLiteral", value });
const str = (value) => ({ type: "StringLiteral", value });
const access = (object, property, computed = false) => ({
  type: "MemberExpression",
  object,
  property,
  computed,
});
const call = (callee, args) => ({
  type: "CallExpression",
  callee,
  arguments: args,
});
function copy(node) {
  if (!node || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map(copy);
  const result = { ...node };
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (Array.isArray(value) || value?.type) result[key] = copy(value);
  }
  return result;
}

function skipAllButComputedKey(path) {
  path.skip();
  if (path.node.computed) path.requeue(path.get("key"));
}
function boundary(path) {
  skipAllButComputedKey(path);
  if (path.node.decorators)
    for (const decorator of path.get("decorators")) path.requeue(decorator);
}
// Arrows use the surrounding receiver. A method's computed key and
// decorators are evaluated outside the method's own environment.
const environmentVisitor = {
  FunctionParent(path) {
    if (!path.isArrowFunctionExpression()) boundary(path);
  },
  Property(path) {
    if (!path.isObjectProperty()) boundary(path);
  },
};

function protectBinding(path, root, name) {
  for (let scope = path.scope; scope; scope = scope.parent) {
    // A field often has the enclosing class scope itself. Renaming its
    // original binding would break initialization emitted by the caller.
    if (scope === root.parentPath.scope) break;
    if (scope.hasOwnBinding(name)) scope.rename(name);
    if (scope === root.scope) break;
  }
}
const visitor = {
  ...environmentVisitor,
  Super(path) {
    const member = path.parentPath;
    if (path.key !== "object" || !member.isMemberExpression()) return;
    const root = this.owner.methodPath;
    if (root.node.computed || root.node.decorators) {
      let branch = member;
      while (branch.parentPath && branch.parentPath !== root)
        branch = branch.parentPath;
      if (branch.key === "key" || branch.listKey === "decorators") return;
    }
    const keep = this.owner.opts.refToPreserve;
    if (keep?.name) protectBinding(path, root, keep.name);
    this.handle(member);
  },
};

function key(state, path) {
  const property = path.node.property;
  if (state.memoiser.has(property)) return state.memoiser.get(property);
  if (!path.node.computed && !state.owner.constantSuper)
    return str(property.name);
  return copy(property);
}
function home(owner) {
  const ref = owner.getObjectRef();
  // Accessing super in a derived constructor checks this before computing a key.
  return owner.isDerivedConstructor
    ? { type: "SequenceExpression", expressions: [self(), ref] }
    : ref;
}
function prototypeTarget(owner) {
  // A field visitor may supply a lazy getSuperRef even for a class
  // without extends. Asking it for a reference schedules an invalid
  // assignment to the absent superclass.
  const enclosing = owner.methodPath.parentPath?.parentPath?.node;
  const implicit =
    (enclosing?.type === "ClassDeclaration" ||
      enclosing?.type === "ClassExpression") &&
    !enclosing.superClass &&
    !owner.opts.superRef;
  const parent = implicit ? null : owner.getSuperRef();
  if (parent) return owner.isStatic ? parent : access(parent, id("prototype"));
  return access(id(owner.isStatic ? "Function" : "Object"), id("prototype"));
}
function instance(owner) {
  return !owner.isStatic && !owner.isPrivateMethod;
}
function read(state, path, forCall) {
  const { owner } = state;
  if (owner.constantSuper)
    return access(prototypeTarget(owner), key(state, path), path.node.computed);
  const args = [home(owner), key(state, path), self()];
  // Babel's runtime flags select prototype lookup and a callable result.
  const flags = (instance(owner) ? 1 : 0) + (forCall ? 2 : 0);
  if (flags) args.push(num(flags));
  return call(owner.file.addHelper("superPropGet"), args);
}
function invoke(state, path, args, optional) {
  const target = read(state, path, true);
  if (state.owner.constantSuper)
    return optimise(target, self(), args, optional);
  const payload = { type: "ArrayExpression", elements: args };
  const applied = call(target, [payload]);
  if (optional) {
    applied.type = "OptionalCallExpression";
    applied.optional = true;
  }
  return applied;
}
function destination(state, path) {
  return access(self(), key(state, path), path.node.computed);
}
const operations = {
  memoise(path, position) {
    if (!path.node.computed) return;
    const expr = path.node.property;
    const variable = path.scope.maybeGenerateMemoised(expr);
    if (variable) this.memoiser.set(expr, variable, position);
  },
  get(path) {
    return read(this, path, false);
  },
  set(path, value) {
    const { owner } = this;
    if (owner.constantSuper)
      return {
        type: "AssignmentExpression",
        operator: "=",
        left: destination(this, path),
        right: value,
      };
    const args = [
      home(owner),
      key(this, path),
      value,
      self(),
      num(path.isInStrictMode() ? 1 : 0),
    ];
    if (instance(owner)) args.push(num(1));
    return call(owner.file.addHelper("superPropSet"), args);
  },
  call(path, args) {
    return invoke(this, path, args, false);
  },
  optionalCall(path, args) {
    return invoke(this, path, args, true);
  },
  boundGet(path) {
    // A tag receives the original object, even after its property access
    // has been replaced by a standalone helper call.
    const bind = access(
      access(
        {
          type: "ArrowFunctionExpression",
          params: [],
          async: false,
          body: num(0),
        },
        id("bind"),
      ),
      id("call"),
    );
    return call(bind, [read(this, path, false), self()]);
  },
  destructureSet(path) {
    if (this.owner.constantSuper) return destination(this, path);
    throw path.buildCodeFrameError(
      "Destructuring to a super field is not supported",
    );
  },
  delete(path) {
    const error = {
      type: "NewExpression",
      callee: id("ReferenceError"),
      arguments: [str("Cannot delete a super property")],
    };
    const fail = call(
      {
        type: "ArrowFunctionExpression",
        params: [],
        async: false,
        body: {
          type: "BlockStatement",
          body: [{ type: "ThrowStatement", argument: error }],
        },
      },
      [],
    );
    if (!path.node.computed) return fail;
    return {
      type: "SequenceExpression",
      expressions: [
        call(this.owner.file.addHelper("toPropertyKey"), [key(this, path)]),
        fail,
      ],
    };
  },
};

class ReplaceSupers {
  constructor(options) {
    this.opts = options;
    this.file = options.file;
    this.methodPath = options.methodPath;
    const node = this.methodPath.node;
    this.isPrivateMethod = node.type === "ClassPrivateMethod";
    this.isStatic =
      !!node.static ||
      node.type === "StaticBlock" ||
      node.type === "ObjectMethod";
    this.isDerivedConstructor =
      node.kind === "constructor" &&
      !!(options.superRef || options.getSuperRef);
    this.constantSuper = options.constantSuper ?? options.isLoose;
  }
  getObjectRef() {
    return copy(this.opts.objectRef ?? this.opts.getObjectRef());
  }
  getSuperRef() {
    return copy(this.opts.superRef ?? this.opts.getSuperRef?.());
  }
  replace() {
    members(this.methodPath, visitor, { ...operations, owner: this });
  }
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ReplaceSupers;
exports.environmentVisitor = environmentVisitor;
exports.skipAllButComputedKey = skipAllButComputedKey;
