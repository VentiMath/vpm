"use strict";

function limit(value, fallback) {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError("Selector limit must be a nonnegative safe integer");
  return value;
}

class Token {
  constructor(type, value, sourceIndex, spelling = value) {
    this.type = type;
    this.value = value;
    this.sourceIndex = sourceIndex;
    this.spaces = { before: "", after: "" };
    this.parent = undefined;
    this.spelling = spelling;
  }
  remove() {
    this.parent?.removeChild(this);
    return this;
  }
  next() {
    return this.parent?.nodes[this.parent.index(this) + 1];
  }
  prev() {
    return this.parent?.nodes[this.parent.index(this) - 1];
  }
  toString() {
    return this.spaces.before + this.spelling + this.spaces.after;
  }
}

class List extends Token {
  constructor(type, value, sourceIndex) {
    super(type, value, sourceIndex);
    this.nodes = [];
  }
  get first() {
    return this.nodes[0];
  }
  get last() {
    return this.nodes[this.nodes.length - 1];
  }
  get length() {
    return this.nodes.length;
  }
  at(i) {
    return this.nodes[i];
  }
  index(node) {
    return typeof node === "number" ? node : this.nodes.indexOf(node);
  }
  removeChild(node) {
    const i = this.index(node);
    if (i >= 0 && i < this.length) {
      this.nodes.splice(i, 1)[0].parent = undefined;
    }
    return this;
  }
  removeAll() {
    for (const child of this.nodes) child.parent = undefined;
    this.nodes.length = 0;
    return this;
  }
  append(node) {
    return insert(this, node, false);
  }
  prepend(node) {
    return insert(this, node, true);
  }
  toString(options) {
    const max = limit(options?.maxNestingDepth, 256);
    // A selector list joins branches with commas. The atoms of each branch
    // are adjacent, including the explicit descendant combinators.
    const stack = [];
    let list = this,
      index = 0,
      depth = 0,
      result = "";
    for (;;) {
      if (index === 0) {
        result += list.spaces.before;
        if (list.type === "pseudo") {
          result += list.value;
          if (list.length) {
            if (++depth > max)
              throw new RangeError("Selector nesting depth exceeded");
            result += "(";
          }
        }
      }
      if (index === list.length) {
        if (list.trailingComma) result += ",";
        if (list.type === "pseudo" && list.length) {
          result += ")";
          depth--;
        }
        result += list.spaces.after;
        if (!stack.length) return result;
        index = stack.pop();
        list = stack.pop();
        continue;
      }
      if (index && list.type !== "selector") result += ",";
      const child = list.nodes[index++];
      if (child.nodes) {
        stack.push(list, index);
        list = child;
        index = 0;
      } else result += child.toString();
    }
  }
}

// Public edits transfer ownership. A token cannot end up in two trees or be
// inserted under one of its descendants.
function insert(list, node, front) {
  if (
    !(node instanceof Token) ||
    node.type === "root" ||
    (node.type === "selector") !== (list.type !== "selector")
  )
    throw new TypeError("Invalid child for " + list.type);
  for (let cursor = list; cursor; cursor = cursor.parent) {
    if (cursor === node) throw new TypeError("Selector tree cycle");
  }
  node.remove();
  node.parent = list;
  if (front) list.nodes.unshift(node);
  else list.nodes.push(node);
  return list;
}

module.exports = { Token, List, limit };
