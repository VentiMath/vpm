"use strict";
const kind = require("vkind-of");
const isRecord = require("vis-plain-object");
const copyLeaf = require("vshallow-clone");

function put(target, key, value, instances) {
  if (key === "__proto__" || (instances === true && key in target)) {
    Object.defineProperty(target, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  } else target[key] = value;
}

// Once the active path grows long, switch to explicit frames and an index
// of ancestors. Populate the index with the path already on the JS stack.
function fillDeep(root, visit, instances) {
  const active = new Map();
  for (let p = root.parent; p; p = p.parent) active.set(p.source, p.target);
  const stack = [];
  function push(source, target) {
    const array = Array.isArray(source);
    const keys = array ? Object.keys(target) : [];

    if (!array) for (const key in source) keys.push(key);
    active.set(source, target);
    stack.push({
      source: array ? target : source,
      original: source,
      target,
      keys,
      next: 0,
    });
  }
  const traversal = { active, push };
  push(root.source, root.target);
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.next === frame.keys.length) {
      active.delete(frame.original);
      stack.pop();
    } else {
      const key = frame.keys[frame.next++];
      put(
        frame.target,
        key,
        visit(frame.source[key], null, 0, traversal),
        instances,
      );
    }
  }
}

function cloneDeep(input, instanceClone) {
  function visit(source, parent, depth, traversal) {
    if (source === null || typeof source !== "object") return source;
    const array = Array.isArray(source);
    let proto;
    if (!array) {
      if (kind(source) !== "object") return copyLeaf(source);
      if (typeof instanceClone === "function") return instanceClone(source);
      if (isRecord(source)) {
        // isRecord has verified the constructor is an intrinsic Object.
        // A foreign record keeps its own realm's Object prototype.
        proto =
          Object.getPrototypeOf(source) === Object.prototype
            ? Object.prototype
            : source.constructor.prototype;
      } else {
        if (instanceClone !== true) return source;
        proto = Object.getPrototypeOf(source);
      }
    }

    // Only active ancestors are shared. Two presets reusing one options
    // object must receive independent copies.
    if (traversal) {
      const back = traversal.active.get(source);
      if (back) return back;
    } else {
      for (let p = parent; p; p = p.parent)
        if (p.source === source) return p.target;
    }
    const target = array
      ? copyLeaf(source)
      : proto === Object.prototype
        ? {}
        : Object.create(proto);
    if (traversal) {
      traversal.push(source, target);
      return target;
    }
    const path = { source, target, parent };
    if (depth === 32) {
      fillDeep(path, visit, instanceClone);
    } else if (array) {
      // The shallow copy already contains the correct functions, primitives
      // and holes. Only object elements need more work.
      if (target.length > 65536) {
        for (const index of Object.keys(target))
          target[index] = visit(target[index], path, depth + 1);
      } else {
        for (let i = 0; i < target.length; i++) {
          const child = target[i];
          if (child !== null && typeof child === "object")
            target[i] = visit(child, path, depth + 1);
        }
      }
    } else {
      for (const key in source) {
        const child = source[key];
        const result =
          child === null || typeof child !== "object"
            ? child
            : visit(child, path, depth + 1);
        put(target, key, result, instanceClone);
      }
    }
    return target;
  }
  return visit(input, null, 0);
}
module.exports = cloneDeep;
