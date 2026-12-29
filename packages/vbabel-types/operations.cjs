"use strict";
const names = require("vbabel-helper-validator-identifier");
module.exports = function operations(t, bindingKeys) {
  const copyKeys = Object.create(null);
  for (const [name, fields] of Object.entries(t.NODE_FIELDS))
    copyKeys[name] = Object.keys(fields);
  function isValidIdentifier(s, reserved = true) {
    return (
      typeof s === "string" &&
      names.isIdentifierName(s) &&
      (!reserved ||
        !(names.isKeyword(s) || names.isStrictReservedWord(s, true)))
    );
  }
  function toIdentifier(input) {
    if (isValidIdentifier(input)) return input;
    let value = String(input)
      .replace(/[^$_\p{ID_Continue}\u200c\u200d]+/gu, "-")
      .replace(/^[^$_\p{ID_Start}]+/u, "")
      .replace(/-+(.)?/gu, (_, ch) => (ch ? ch.toUpperCase() : ""));
    return isValidIdentifier(value) ? value : "_" + value;
  }
  function toBindingIdentifierName(s) {
    const id = toIdentifier(s);
    return id === "arguments" || id === "eval" ? "_" + id : id;
  }
  function traverseFast(root, fn, state = {}) {
    const queue = [root];
    while (queue.length) {
      const n = queue.pop();
      if (!n) continue;
      const keys = t.VISITOR_KEYS[n.type];
      if (!Array.isArray(keys)) continue;
      const todo = fn(n, state);
      if (todo === traverseFast.stop) return true;
      if (todo === traverseFast.skip) continue;
      if (n.type === "Identifier" && !n.typeAnnotation && !n.decorators)
        continue;
      for (let i = keys.length - 1; i >= 0; i--) {
        const child = n[keys[i]];
        if (Array.isArray(child)) {
          for (let j = child.length - 1; j >= 0; j--) queue.push(child[j]);
        } else if (child) queue.push(child);
      }
    }
    return false;
  }
  traverseFast.stop = Symbol("stop");
  traverseFast.skip = Symbol("skip");
  function traverse(root, visitor, state) {
    const enter = typeof visitor === "function" ? visitor : visitor.enter;
    const parents = [];
    function walk(node) {
      const keys = t.VISITOR_KEYS[node?.type];
      if (!Array.isArray(keys)) return;
      enter?.call(state, node, parents, state);
      for (const key of keys) {
        const value = node[key];
        if (Array.isArray(value)) {
          for (let index = 0; index < value.length; index++) {
            parents.push({ node, key, index });
            walk(value[index]);
            parents.pop();
          }
        } else if (value) {
          parents.push({ node, key });
          walk(value);
          parents.pop();
        }
      }
      visitor.exit?.call(state, node, parents, state);
    }
    walk(root);
  }
  function cloneNode(node, deep = true, withoutLoc = false) {
    let comments;
    function copyComment(v) {
      comments ??= new Map();
      if (!comments.has(v))
        comments.set(v, {
          type: v.type,
          value: v.value,
          loc: withoutLoc ? null : v.loc,
        });
      return comments.get(v);
    }
    function copy(n) {
      if (!n || typeof n !== "object") return n;
      if (Array.isArray(n)) return n.map(copy);
      if (!n.type || typeof n.type !== "string") return n;
      if (n.type === "CommentLine" || n.type === "CommentBlock")
        return copyComment(n);
      const keys = copyKeys[n.type];
      if (!keys) throw TypeError("Unknown node " + n.type);
      const result = { type: n.type };
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (Object.hasOwn(n, key)) result[key] = deep ? copy(n[key]) : n[key];
      }
      if ("loc" in n) result.loc = withoutLoc ? null : n.loc;
      if (
        n.leadingComments !== undefined ||
        n.trailingComments !== undefined ||
        n.innerComments !== undefined
      ) {
        for (const key of t.COMMENT_KEYS)
          if (n[key] !== undefined)
            result[key] = deep && n[key] ? n[key].map(copyComment) : n[key];
      }
      if (n.extra) result.extra = { ...n.extra };
      return result;
    }
    return copy(node);
  }
  function removeProperties(node, opts = {}) {
    for (const key of [
      "start",
      "end",
      "loc",
      "raw",
      "rawValue",
      "tokens",
      "errors",
      "extra",
      "comments",
    ]) {
      if (node[key] != null) node[key] = undefined;
    }
    if (!opts.preserveComments) removeComments(node);
    for (const k of Reflect.ownKeys(node))
      if (typeof k === "symbol" || k[0] === "_") node[k] = undefined;
  }
  function removePropertiesDeep(n, options) {
    traverseFast(n, (child) => removeProperties(child, options));
    return n;
  }
  function addComments(node, where, comments) {
    if (!node || !comments) return node;
    const key = where + "Comments",
      existing = node[key] || [];
    node[key] =
      where === "leading"
        ? comments.concat(existing)
        : existing.concat(comments);
    return node;
  }
  function addComment(node, where, value, line = false) {
    return addComments(node, where, [
      { type: line ? "CommentLine" : "CommentBlock", value },
    ]);
  }
  function removeComments(node) {
    for (const k of t.COMMENT_KEYS) node[k] = null;
    return node;
  }
  function inherit(node, parent, key) {
    if (node && parent)
      node[key] = [...new Set([...(node[key] || []), ...(parent[key] || [])])];
  }
  function inheritsComments(node, parent) {
    for (const k of t.COMMENT_KEYS) inherit(node, parent, k);
    return node;
  }
  function inherits(node, parent) {
    if (!parent || !node) return node;
    for (const k of t.INHERIT_KEYS.optional)
      if (node[k] == null) node[k] = parent[k];
    for (const k of Object.keys(parent))
      if (k.startsWith("_") && k !== "__clone" && k !== "__proto__")
        node[k] = parent[k];
    for (const k of t.INHERIT_KEYS.force) node[k] = parent[k];
    return inheritsComments(node, parent);
  }
  function isNodesEquivalent(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object")
      return false;
    if (Array.isArray(a))
      return (
        Array.isArray(b) &&
        a.length === b.length &&
        a.every((v, i) => isNodesEquivalent(v, b[i]))
      );
    if (a.type !== b.type) return false;
    if (!t.isNode(a))
      return (
        Object.keys(a).length === Object.keys(b).length && t.shallowEqual(a, b)
      );
    for (const k of Object.keys(t.NODE_FIELDS[a.type]))
      if (!isNodesEquivalent(a[k], b[k])) return false;
    return true;
  }
  function isScope(n, parent) {
    if (
      t.isBlockStatement(n) &&
      (t.isFunction(parent) || t.isCatchClause(parent))
    )
      return false;
    if (t.isPattern(n) && (t.isFunction(parent) || t.isCatchClause(parent)))
      return true;
    return t.isScopable(n);
  }
  function isBinding(node, parent, grandparent) {
    if (t.isObjectProperty(parent) && t.isObjectExpression(grandparent))
      return false;
    const keys = bindingKeys[parent?.type];
    return (
      Array.isArray(keys) &&
      keys.some((k) =>
        Array.isArray(parent[k])
          ? parent[k].includes(node)
          : node === parent[k],
      )
    );
  }
  function isReferenced(node, p, g) {
    switch (p?.type) {
      case "MemberExpression":
      case "OptionalMemberExpression":
      case "JSXMemberExpression":
        return p.object === node || !!p.computed;
      case "ObjectProperty":
        return p.key === node ? !!p.computed : !t.isObjectPattern(g);
      case "ClassPrivateProperty":
      case "ClassProperty":
      case "ClassAccessorProperty":
      case "ObjectMethod":
      case "ClassMethod":
      case "ClassPrivateMethod":
        return p.key === node
          ? !!p.computed
          : !t.isFunction(p) || p.body === node;
      case "VariableDeclarator":
        return p.init === node;
      case "ClassDeclaration":
      case "ClassExpression":
        return p.id !== node;
      case "ExportSpecifier":
        return p.local === node && !g?.source;
      case "AssignmentPattern":
      case "AssignmentExpression":
        return p.right === node;
      case "CatchClause":
        return p.param !== node;
      case "MetaProperty":
      case "PrivateName":
      case "LabeledStatement":
      case "BreakStatement":
      case "ContinueStatement":
      case "RestElement":
      case "ImportSpecifier":
      case "ImportNamespaceSpecifier":
      case "ImportDefaultSpecifier":
      case "ExportNamespaceSpecifier":
      case "ExportDefaultSpecifier":
      case "ArrayPattern":
      case "ObjectPattern":
      case "ImportAttribute":
      case "TSPropertySignature":
        return false;
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        return p.body === node;
      case "JSXAttribute":
        return p.value === node;
      case "TSEnumMember":
        return p.id !== node;
      default:
        return true;
    }
  }
  function collect(input, duplicates, outer, noNames, assignment) {
    const out = Object.create(null),
      queue = Array.isArray(input) ? input.slice() : [input];
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i];
      if (!n) continue;
      if (t.isIdentifier(n)) {
        if (duplicates) (out[n.name] ??= []).push(n);
        else out[n.name] = n;
        continue;
      }
      if (t.isExportDeclaration(n) && t.isDeclaration(n.declaration)) {
        queue.push(n.declaration);
        continue;
      }
      if (outer && (t.isFunctionDeclaration(n) || t.isFunctionExpression(n))) {
        if (t.isFunctionDeclaration(n)) queue.push(n.id);
        continue;
      }
      if (
        assignment &&
        ![
          "AssignmentExpression",
          "AssignmentPattern",
          "ArrayPattern",
          "ObjectPattern",
          "ObjectProperty",
          "UpdateExpression",
          "RestElement",
          "ForInStatement",
          "ForOfStatement",
        ].includes(n.type)
      )
        continue;
      const keys = bindingKeys[n.type];
      if (!Array.isArray(keys)) continue;
      for (const k of keys) {
        if (noNames && k === "id" && t.isFunction(n)) continue;
        const value = n[k];
        if (Array.isArray(value)) queue.push(...value);
        else if (value) queue.push(value);
      }
    }
    return out;
  }
  function getBindingIdentifiers(
    n,
    duplicates = false,
    outer = false,
    noNames = false,
  ) {
    return collect(n, duplicates, outer, noNames, false);
  }
  getBindingIdentifiers.keys = bindingKeys;
  function isLet(n) {
    return (
      t.isVariableDeclaration(n) &&
      (n.kind !== "var" || !!n[t.BLOCK_SCOPED_SYMBOL])
    );
  }
  function isBlockScoped(n) {
    return t.isClassDeclaration(n) || t.isFunctionDeclaration(n) || isLet(n);
  }
  function isSpecifierDefault(n) {
    const key = n?.imported || n?.exported;
    return (
      t.isImportDefaultSpecifier(n) ||
      t.isIdentifier(key, { name: "default" }) ||
      t.isStringLiteral(key, { value: "default" })
    );
  }
  function getFunctionName(node, parent) {
    let originalNode = node.id;
    if (!originalNode && t.isVariableDeclarator(parent, { init: node }))
      originalNode = parent.id;
    if (
      !originalNode &&
      t.isAssignmentExpression(parent, { right: node, operator: "=" })
    )
      originalNode = parent.left;
    const container = t.isMethod(node) ? node : parent;
    if (
      !originalNode &&
      (container === node || parent?.value === node) &&
      container?.key &&
      (!container.computed || t.isLiteral(container.key))
    )
      originalNode = container.key;
    if (t.isIdentifier(originalNode))
      return { name: originalNode.name, originalNode };
    if (t.isLiteral(originalNode))
      return { name: String(originalNode.value), originalNode };
    if (t.isPrivateName(originalNode))
      return { name: "#" + originalNode.id.name, originalNode };
    return null;
  }
  function toBlock(node, parent) {
    if (t.isBlockStatement(node)) return node;
    if (t.isEmptyStatement(node)) return t.blockStatement([]);
    return t.blockStatement([
      t.isStatement(node)
        ? node
        : t.isFunction(parent)
          ? t.returnStatement(node)
          : t.expressionStatement(node),
    ]);
  }
  function ensureBlock(n, k = "body") {
    return (n[k] = toBlock(n[k], n));
  }
  function toExpression(n) {
    if (t.isExpressionStatement(n)) return n.expression;
    if (t.isClass(n)) n.type = "ClassExpression";
    if (t.isFunctionDeclaration(n)) n.type = "FunctionExpression";
    if (!t.isExpression(n))
      throw TypeError("Cannot convert " + n.type + " to an expression");
    return n;
  }
  function toStatement(n, ignore = false) {
    if (t.isStatement(n)) return n;
    if (n.id && (t.isClass(n) || t.isFunction(n))) {
      n.type = t.isClass(n) ? "ClassDeclaration" : "FunctionDeclaration";
      return n;
    }
    if (t.isAssignmentExpression(n)) return t.expressionStatement(n);
    if (ignore) return false;
    throw TypeError("Cannot convert " + n.type + " to a statement");
  }
  function toComputedKey(n, key = n.key ?? n.property) {
    return !n.computed && t.isIdentifier(key) ? t.stringLiteral(key.name) : key;
  }
  function valueToNode(val) {
    if (val === null) return t.nullLiteral();
    switch (typeof val) {
      case "undefined":
        return t.identifier("undefined");
      case "boolean":
        return t.booleanLiteral(val);
      case "string":
        return t.stringLiteral(val);
      case "bigint":
        return val < 0
          ? t.unaryExpression("-", t.bigIntLiteral(String(-val)))
          : t.bigIntLiteral(String(val));
      case "number": {
        const abs = Math.abs(val),
          value = Number.isFinite(abs)
            ? t.numericLiteral(abs)
            : t.binaryExpression(
                "/",
                t.numericLiteral(Number.isNaN(val) ? 0 : 1),
                t.numericLiteral(0),
              );
        return val < 0 || Object.is(val, -0)
          ? t.unaryExpression("-", value)
          : value;
      }
      case "object":
        if (Array.isArray(val))
          return t.arrayExpression(Array.from(val, valueToNode));
        if (val instanceof RegExp)
          return t.regExpLiteral(val.source, val.flags);
        if (
          Object.getPrototypeOf(val) === null ||
          Object.getPrototypeOf(val) === Object.prototype
        )
          return t.objectExpression(
            Object.keys(val).map((k) =>
              t.objectProperty(
                k !== "__proto__" && isValidIdentifier(k)
                  ? t.identifier(k)
                  : t.stringLiteral(k),
                valueToNode(val[k]),
                k === "__proto__",
              ),
            ),
          );
    }
    throw TypeError("Unsupported literal value");
  }
  function matchesPattern(node, pattern, partial = false) {
    if (!t.isMemberExpression(node)) return false;
    const parts = Array.isArray(pattern) ? pattern : pattern.split("."),
      names = [];
    while (t.isMemberExpression(node)) {
      names.push(node.property);
      node = node.object;
    }
    names.push(node);
    names.reverse();
    return (
      (names.length === parts.length ||
        (partial && names.length > parts.length)) &&
      parts.every(
        (part, i) =>
          t.isIdentifier(names[i], { name: part }) ||
          t.isStringLiteral(names[i], { value: part }) ||
          (part === "this" && t.isThisExpression(names[i])),
      )
    );
  }
  function buildMatchMemberExpression(pattern, partial) {
    const parts = pattern.split(".");
    return (node) =>
      t.isMemberExpression(node) && matchesPattern(node, parts, partial);
  }
  function buildChildren(node) {
    const out = [];
    for (let child of node.children) {
      if (t.isJSXText(child)) {
        const lines = child.value.split(/\r\n?|\n/);
        let last = 0;
        lines.forEach((line, i) => {
          if (/[^ \t]/.test(line)) last = i;
        });
        let text = "";
        lines.forEach((raw, i) => {
          let line = raw.replace(/\t/g, " ");
          if (i) line = line.replace(/^ +/, "");
          if (i < lines.length - 1) line = line.replace(/ +$/, "");
          if (line) text += line + (i < last ? " " : "");
        });
        if (text) out.push(inherits(t.stringLiteral(text), child));
      } else {
        if (t.isJSXExpressionContainer(child)) child = child.expression;
        if (!t.isJSXEmptyExpression(child)) out.push(child);
      }
    }
    return out;
  }
  Object.assign(t, {
    isValidIdentifier,
    toIdentifier,
    toBindingIdentifierName,
    traverseFast,
    traverse,
    cloneNode,
    clone: (n) => cloneNode(n, false),
    cloneDeep: (n) => cloneNode(n),
    cloneDeepWithoutLoc: (n) => cloneNode(n, true, true),
    cloneWithoutLoc: (n) => cloneNode(n, false, true),
    removeProperties,
    removePropertiesDeep,
    addComment,
    addComments,
    removeComments,
    inherits,
    inheritsComments,
    isNodesEquivalent,
    isScope,
    isBinding,
    isReferenced,
    getBindingIdentifiers,
    getOuterBindingIdentifiers: (n, duplicates) =>
      getBindingIdentifiers(n, duplicates, true),
    getAssignmentIdentifiers: (n) => collect(n, false, false, false, true),
    isBlockScoped,
    isLet,
    isVar: (n) =>
      t.isVariableDeclaration(n, { kind: "var" }) && !n[t.BLOCK_SCOPED_SYMBOL],
    isSpecifierDefault,
    getFunctionName,
    toBlock,
    ensureBlock,
    toStatement,
    toExpression,
    toComputedKey,
    valueToNode,
    buildUndefinedNode: () => t.unaryExpression("void", t.numericLiteral(0)),
    matchesPattern,
    buildMatchMemberExpression,
    react: {
      isReactComponent: buildMatchMemberExpression("React.Component"),
      isCompatTag: (name) => /^[a-z]/.test(name || ""),
      buildChildren,
    },
    appendToMemberExpression(n, key, computed = false) {
      n.object = t.memberExpression(n.object, n.property, n.computed);
      n.property = key;
      n.computed = computed;
      return n;
    },
    prependToMemberExpression(n, head) {
      if (t.isSuper(n.object)) throw TypeError("Cannot prefix super");
      n.object = t.memberExpression(head, n.object);
      return n;
    },
  });
  for (const pos of ["Leading", "Trailing", "Inner"])
    t["inherit" + pos + "Comments"] = (n, parent) =>
      inherit(n, parent, pos.toLowerCase() + "Comments");
};
