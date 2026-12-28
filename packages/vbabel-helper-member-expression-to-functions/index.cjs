"use strict";
const {
  isTransparentExprWrapper,
} = require("vbabel-helper-skip-transparent-expression-wrappers");
const ref = (variable) => ({ type: "Identifier", name: variable.name });
const assign = (left, right) => ({
  type: "AssignmentExpression",
  operator: "=",
  left,
  right,
});
const seq = (...expressions) => ({ type: "SequenceExpression", expressions });
const op = (type, operator, left, right) => ({ type, operator, left, right });
const absent = () => ({
  type: "UnaryExpression",
  operator: "void",
  prefix: true,
  argument: { type: "NumericLiteral", value: 0 },
});
const optional = (node) =>
  node.type === "OptionalMemberExpression" ||
  node.type === "OptionalCallExpression";

// Handlers request the read before they build the enclosing write. A write's
// receiver may run first, so the handler supplies the position of the capture.
class Captures {
  constructor() {
    this.slots = new WeakMap();
  }
  set(value, variable, position) {
    this.slots.set(value, { variable, position });
  }
  has(value) {
    return this.slots.has(value);
  }
  get(value) {
    const record = this.slots.get(value);
    if (!record) return undefined;
    const variable = ref(record.variable);
    return --record.position === 0 ? assign(variable, value) : variable;
  }
}

function context(path) {
  while (path.parentPath && isTransparentExprWrapper(path.parent))
    path = path.parentPath;
  return path;
}
function writablePattern(path) {
  const p = path.parent;
  switch (p.type) {
    case "ArrayPattern":
      return true;
    case "ObjectProperty":
      return (
        path.key === "value" && path.parentPath.parentPath.isObjectPattern()
      );
    case "RestElement":
      return path.key === "argument";
    case "AssignmentPattern":
    case "ForInStatement":
    case "ForOfStatement":
      return path.key === "left";
    default:
      return false;
  }
}
function change(state, member, update) {
  const local = member.scope.generateDeclaredUidIdentifier("value");
  state.memoise(member, 2);
  const start = assign(ref(local), state.get(member));
  // Use a real JS update to retain ToNumeric, including strings and bigint.
  const step = {
    type: "UpdateExpression",
    operator: update.operator,
    prefix: update.prefix,
    argument: ref(local),
  };
  if (update.prefix) return state.set(member, seq(start, step));
  const previous = member.scope.generateDeclaredUidIdentifier("previous");
  const write = state.set(
    member,
    seq(start, assign(ref(previous), step), ref(local)),
  );
  return seq(write, ref(previous));
}
function write(state, member, node) {
  if (node.operator === "=") return state.set(member, node.right);
  const operator = node.operator.slice(0, -1);
  const conditional =
    operator === "&&" || operator === "||" || operator === "??";
  state.memoise(member, conditional ? 1 : 2);
  const left = state.get(member);
  if (conditional)
    return op(
      "LogicalExpression",
      operator,
      left,
      state.set(member, node.right),
    );
  return state.set(member, op("BinaryExpression", operator, left, node.right));
}

function ordinary(state, member) {
  const use = context(member);
  const parent = use.parent,
    outer = use.parentPath;
  const update = parent.type === "UpdateExpression";
  if (
    update ||
    (parent.type === "AssignmentExpression" && use.key === "left")
  ) {
    if (state.simpleSet) member.replaceWith(state.simpleSet(member));
    else
      outer.replaceWith(
        update ? change(state, member, parent) : write(state, member, parent),
      );
  } else if (
    use.key === "callee" &&
    (parent.type === "CallExpression" ||
      parent.type === "OptionalCallExpression")
  ) {
    outer.replaceWith(
      parent.optional
        ? state.optionalCall(member, parent.arguments)
        : state.call(member, parent.arguments),
    );
  } else if (parent.type === "TaggedTemplateExpression" && use.key === "tag") {
    // Loose private-field handlers read their operand once for the method
    // and again for bind. Capture it before the tag's template is evaluated.
    const original = member.node.object;
    const temp =
      state.simpleSet && member.scope.maybeGenerateMemoised(original);
    if (temp) {
      member.node.object = ref(temp);
      member.replaceWith(
        seq(assign(ref(temp), original), state.boundGet(member)),
      );
    } else member.replaceWith(state.boundGet(member));
  } else if (
    parent.type === "UnaryExpression" &&
    parent.operator === "delete"
  ) {
    outer.replaceWith(state.delete(member));
  } else if (writablePattern(use)) {
    member.replaceWith(state.destructureSet(member));
  } else member.replaceWith(state.get(member));
}

function ordinaryLink(node, base) {
  if (node.type === "OptionalCallExpression")
    return {
      ...node,
      type: "CallExpression",
      callee: base,
      optional: undefined,
    };
  return {
    ...node,
    type: "MemberExpression",
    object: base,
    optional: undefined,
  };
}
function callWithReceiver(fn, receiver, args) {
  const member = (object, name) => ({
    type: "MemberExpression",
    object,
    property: ref({ name }),
    computed: false,
  });
  const intrinsic = {
    type: "ArrowFunctionExpression",
    params: [],
    body: absent(),
    async: false,
  };
  return {
    type: "CallExpression",
    callee: member(member(intrinsic, "call"), "call"),
    arguments: [fn, receiver, ...args],
  };
}
// Collect null checks from the base outwards. A missing earlier link
// bypasses the remaining checks as well as the final access.
function guarded(state, member, loose) {
  const scope = member.scope,
    links = [];
  let base = member.node;
  while (optional(base)) {
    links.push(base);
    base = base.object ?? base.callee;
  }
  let test;
  for (let i = links.length - 1; i >= 0; i--) {
    const link = links[i];
    const call = link.type === "OptionalCallExpression";
    let receiver;
    if (link.optional) {
      if (call && base.type === "MemberExpression") {
        if (base.object.type === "Super") receiver = { type: "ThisExpression" };
        else {
          receiver = scope.generateDeclaredUidIdentifier("receiver");
          base = { ...base, object: assign(ref(receiver), base.object) };
        }
      }
      const local = scope.generateDeclaredUidIdentifier("base");
      const once = assign(ref(local), base);
      const check = op("BinaryExpression", loose ? "==" : "===", once, {
        type: "NullLiteral",
      });
      const missing = loose
        ? check
        : op(
            "LogicalExpression",
            "||",
            check,
            op("BinaryExpression", "===", ref(local), absent()),
          );
      test = test ? op("LogicalExpression", "||", test, missing) : missing;
      base = ref(local);
    }
    if (i)
      base = receiver
        ? callWithReceiver(base, receiver, link.arguments)
        : ordinaryLink(link, base);
  }
  if (!test) return ordinary(state, member);
  member.node.object = base;
  let root = member;
  let value;
  const first = root.parent;
  const called =
    root.key === "callee" && first.type === "OptionalCallExpression";
  const directDelete =
    first.type === "UnaryExpression" && first.operator === "delete";
  let inChain = false;
  if (called) {
    root = root.parentPath;
    inChain = !!first.optional;
    value = inChain
      ? state.optionalCall(member, first.arguments)
      : state.call(member, first.arguments);
  } else if (directDelete) {
    value = state.delete(member);
  } else {
    const usage = context(root);
    const bound =
      (usage.parent.type === "CallExpression" && usage.key === "callee") ||
      (usage.parent.type === "TaggedTemplateExpression" && usage.key === "tag");
    value = bound ? state.boundGet(member) : state.get(member);
  }
  while (
    optional(root.parent) &&
    (root.key === "object" || root.key === "callee")
  ) {
    const key = root.key;
    root = root.parentPath;
    inChain ||= !!root.node.optional;
    value = inChain
      ? { ...root.node, [key]: value }
      : ordinaryLink(root.node, value);
  }
  const deleting =
    root.parent.type === "UnaryExpression" && root.parent.operator === "delete";
  if (deleting) {
    root = root.parentPath;
    if (!directDelete) value = { ...root.node, argument: value };
  }
  root.replaceWith({
    type: "ConditionalExpression",
    test,
    consequent: deleting ? { type: "BooleanLiteral", value: true } : absent(),
    alternate: value,
  });
}

function handle(member, noDocumentAll = false) {
  if (member.node.type === "OptionalMemberExpression")
    guarded(this, member, noDocumentAll);
  else ordinary(this, member);
}
function transform(path, visitor, handlers) {
  path.traverse(visitor, { ...handlers, memoiser: new Captures(), handle });
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = transform;
