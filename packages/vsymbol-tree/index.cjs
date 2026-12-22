"use strict";

const position = Object.freeze({
  DISCONNECTED: 1,
  PRECEDING: 2,
  FOLLOWING: 4,
  CONTAINS: 8,
  CONTAINED_BY: 16,
});

// Walk records directly after the first lookup. A WeakMap owns the
// association, so the same (even frozen) object can be in unrelated trees.
class Link {
  constructor(value) {
    this.value = value;
    this.up = this.prev = this.next = this.first = this.last = null;
    this.count = 0;
    this.revision = 0;
    this.rank = -1;
    this.stamp = -1;
  }
}
function deepest(link) {
  while (link.last) link = link.last;
  return link;
}
function afterBranch(link, root) {
  while (link && link !== root) {
    if (link.next) return link.next;
    link = link.up;
  }
  return null;
}
function forward(link, root) {
  return link.first || afterBranch(link, root);
}
function backward(link, root) {
  return link === root ? null : link.prev ? deepest(link.prev) : link.up;
}
const next = (link) => link.next,
  previous = (link) => link.prev,
  up = (link) => link.up;

// Capture the successor before the caller can remove the yielded object.
class Cursor {
  #current;
  #root;
  #advance;
  constructor(start, root, advance) {
    this.#current = start;
    this.#root = root;
    this.#advance = advance;
  }
  [Symbol.iterator]() {
    return this;
  }
  next() {
    const link = this.#current;
    if (!link) return { value: this.#root.value, done: true };
    this.#current = this.#advance(link, this.#root);
    return { value: link.value, done: false };
  }
}
function collect(link, root, advance, options) {
  const result = options?.array ?? [],
    filter = options?.filter;
  while (link) {
    const item = link.value;
    link = advance(link, root);
    if (!filter || filter.call(options.thisArg, item)) result.push(item);
  }
  return result;
}

// Only edits before existing siblings invalidate ranks. Fill the gap
// back to the nearest previously indexed sibling at most once per edit.
function indexOf(link) {
  const parent = link.up;
  if (!parent) return -1;
  const revision = parent.revision;
  if (link.stamp !== revision) {
    let start = link;
    while (start.prev && start.prev.stamp !== revision) start = start.prev;
    let i = start.prev ? start.prev.rank + 1 : 0;
    for (; ; start = start.next) {
      start.stamp = revision;
      start.rank = i++;
      if (start === link) break;
    }
  }
  return link.rank;
}
function depth(link) {
  let result = 0;
  while (link.up) {
    result++;
    link = link.up;
  }
  return result;
}
function attach(child, parent, left, right) {
  if (child.up || child.prev || child.next)
    throw new Error(
      "Object already belongs to this tree. Remove it before inserting it again.",
    );
  if (child === left || child === right || child === parent)
    throw new Error("Cannot insert an object relative to itself");
  // A detached leaf cannot be an ancestor. Keep that common case O(1).
  if (child.first)
    for (let at = parent; at; at = at.up)
      if (at === child)
        throw new Error("Cannot insert an ancestor into its own subtree");
  child.up = parent;
  child.prev = left;
  child.next = right;
  if (left) left.next = child;
  else if (parent) parent.first = child;
  if (right) right.prev = child;
  else if (parent) parent.last = child;
  if (parent) {
    if (right) parent.revision++;
    child.stamp = right ? -1 : parent.revision;
    child.rank = parent.count++;
  }
  return child.value;
}
class SymbolTree {
  static TreePosition = position;
  #links = new WeakMap();
  #record(object) {
    let link = this.#links.get(object);
    if (!link) {
      link = new Link(object);
      this.#links.set(object, link);
    }
    return link;
  }
  initialize(object) {
    this.#record(object);
    return object;
  }
  parent(object) {
    return this.#links.get(object)?.up?.value ?? null;
  }
  firstChild(object) {
    return this.#links.get(object)?.first?.value ?? null;
  }
  lastChild(object) {
    return this.#links.get(object)?.last?.value ?? null;
  }
  hasChildren(object) {
    return !!this.#links.get(object)?.first;
  }
  nextSibling(object) {
    return this.#links.get(object)?.next?.value ?? null;
  }
  previousSibling(object) {
    return this.#links.get(object)?.prev?.value ?? null;
  }
  lastInclusiveDescendant(object) {
    return deepest(this.#record(object)).value;
  }
  childrenCount(object) {
    return this.#links.get(object)?.count ?? 0;
  }
  index(object) {
    const link = this.#links.get(object);
    return link ? indexOf(link) : -1;
  }
  following(object, options) {
    const link = this.#links.get(object);
    if (!link) return null;
    const root = options?.root && this.#links.get(options.root);
    return (
      (options?.skipChildren ? afterBranch(link, root) : forward(link, root))
        ?.value ?? null
    );
  }
  preceding(object, options) {
    const link = this.#links.get(object);
    if (!link) return null;
    return (
      backward(link, options?.root && this.#links.get(options.root))?.value ??
      null
    );
  }
  childrenToArray(parent, options) {
    const p = this.#record(parent);
    return collect(p.first, p, next, options);
  }
  ancestorsToArray(object, options) {
    const c = this.#record(object);
    return collect(c, c, up, options);
  }
  treeToArray(root, options) {
    const c = this.#record(root);
    return collect(c, c, forward, options);
  }
  childrenIterator(parent, options) {
    const p = this.#record(parent);
    return options?.reverse
      ? new Cursor(p.last, p, previous)
      : new Cursor(p.first, p, next);
  }
  ancestorsIterator(object) {
    const c = this.#record(object);
    return new Cursor(c, c, up);
  }
  treeIterator(root, options) {
    const c = this.#record(root);
    return options?.reverse
      ? new Cursor(deepest(c), c, backward)
      : new Cursor(c, c, forward);
  }
  previousSiblingsIterator(object) {
    const c = this.#record(object);
    return new Cursor(c.prev, c, previous);
  }
  nextSiblingsIterator(object) {
    const c = this.#record(object);
    return new Cursor(c.next, c, next);
  }
  compareTreePosition(left, right) {
    if (left === right) return 0;
    let a = this.#links.get(left),
      b = this.#links.get(right);
    if (!a || !b) return position.DISCONNECTED;
    let delta = depth(a) - depth(b);
    if (delta > 0) {
      while (delta-- > 0) a = a.up;
      if (a === b) return position.CONTAINS | position.PRECEDING;
    } else {
      while (delta++ < 0) b = b.up;
      if (a === b) return position.CONTAINED_BY | position.FOLLOWING;
    }
    while (a.up !== b.up) {
      a = a.up;
      b = b.up;
    }
    if (!a.up) return position.DISCONNECTED;
    return indexOf(a) < indexOf(b) ? position.FOLLOWING : position.PRECEDING;
  }
  remove(object) {
    const link = this.#links.get(object);
    if (!link) return object;
    const { up: parent, prev: left, next: right } = link;
    if (left) left.next = right;
    else if (parent) parent.first = right;
    if (right) right.prev = left;
    else if (parent) parent.last = left;
    if (parent) {
      parent.count--;
      if (right) parent.revision++;
    }
    link.up = link.prev = link.next = null;
    return object;
  }
  insertBefore(reference, object) {
    const ref = this.#record(reference);
    return attach(this.#record(object), ref.up, ref.prev, ref);
  }
  insertAfter(reference, object) {
    const ref = this.#record(reference);
    return attach(this.#record(object), ref.up, ref, ref.next);
  }
  prependChild(parent, object) {
    const p = this.#record(parent);
    return attach(this.#record(object), p, null, p.first);
  }
  appendChild(parent, object) {
    const p = this.#record(parent);
    return attach(this.#record(object), p, p.last, null);
  }
}
module.exports = SymbolTree;
