"use strict";

// The parent keeps the next property and array offset while a child is
// active. Only the current path is tracked, so reused nodes get a visit
// for each edge. A child never has to recurse through its siblings.
function frame(node, owner, key, index) {
  return {
    node,
    owner,
    depth: owner ? owner.depth + 1 : 0,
    key,
    index,
    keys: null,
    field: 0,
    list: null,
    offset: 0,
  };
}
function isNode(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.type === "string"
  );
}
function nextChild(parent) {
  while (true) {
    if (parent.list) {
      const items = parent.list;
      while (parent.offset < items.length) {
        const i = parent.offset++;
        if (!Object.hasOwn(items, i)) continue;
        const child = items[i];
        if (isNode(child))
          return frame(child, parent, parent.keys[parent.field - 1], i);
      }
      parent.list = null;
    }
    if (parent.field === parent.keys.length) return null;
    const key = parent.keys[parent.field++];
    if (key === "type" || !Object.hasOwn(parent.node, key)) continue;
    const child = parent.node[key];
    if (Array.isArray(child)) {
      parent.list = child;
      parent.offset = 0;
    } else if (isNode(child)) return frame(child, parent, key, null);
  }
}
function cursor(root, { enter, leave }) {
  // A short parent chain is cheaper to scan than a hash table per walk.
  // Switch once on deep input to bound the work per edge.
  let active = null;
  function check(node, parent) {
    if (active) {
      if (active.has(node)) throw new TypeError("Cyclic AST child");
    } else {
      for (let f = parent; f; f = f.owner)
        if (f.node === node) throw new TypeError("Cyclic AST child");
    }
  }
  let current = frame(root, null, undefined, undefined);
  let discard = false,
    prune = false,
    substitute = null;
  const tools = {
    skip() {
      prune = true;
    },
    remove() {
      discard = true;
    },
    replace(node) {
      if (!isNode(node))
        throw new TypeError("Expected an AST node with a string type");
      substitute = node;
    },
  };
  function visit() {
    const f = current;
    const handler = f.keys === null ? enter : leave;
    if (handler)
      return handler.call(
        tools,
        f.node,
        f.owner ? f.owner.node : null,
        f.key,
        f.index,
      );
  }
  function descend(f) {
    check(f.node, f.owner);
    current = f;
  }
  function advance() {
    const f = current,
      owner = f.owner;
    const entering = f.keys === null;
    if (!entering && active) active.delete(f.node);
    if (discard) {
      if (owner) {
        if (f.index === null) delete owner.node[f.key];
        else {
          owner.list.splice(f.index, 1);
          // The next sibling now occupies the removed slot.
          owner.offset--;
        }
      }
      f.node = null;
    } else if (substitute) {
      check(substitute, owner);
      f.node = substitute;
      if (owner) {
        if (f.index === null) owner.node[f.key] = substitute;
        else owner.list[f.index] = substitute;
      }
    }
    const expand = entering && !discard && !prune;
    discard = prune = false;
    substitute = null;
    if (expand) {
      if (!active && f.depth === 24) {
        active = new Set();
        for (let a = owner; a; a = a.owner) active.add(a.node);
      }
      if (active) active.add(f.node);
      f.keys = Object.keys(f.node);
      const child = nextChild(f);
      if (child) descend(child);
      return true;
    }
    if (!owner) return false;
    const sibling = nextChild(owner);
    if (sibling) descend(sibling);
    else current = owner;
    return true;
  }
  return { visit, advance, result: () => current.node };
}

function walk(ast, handlers) {
  if (ast == null) return ast;
  const path = cursor(ast, handlers);
  do {
    path.visit();
  } while (path.advance());
  return path.result();
}
async function asyncWalk(ast, handlers) {
  if (ast == null) return ast;
  const path = cursor(ast, handlers);
  do {
    await path.visit();
  } while (path.advance());
  return path.result();
}
module.exports = { walk, asyncWalk };
