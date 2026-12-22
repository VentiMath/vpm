"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const Tree = require("vsymbol-tree");
test("two independent trees on frozen and inherited objects", async () => {
  assert.equal((await import("vsymbol-tree")).default, Tree);
  const t = new Tree("a"),
    v = new Tree("a"),
    a = Object.freeze({}),
    b = Object.create(a);
  assert.equal(t.initialize(a), a);
  assert.equal(t.appendChild(a, b), b);
  v.appendChild(b, a);
  assert.equal(t.parent(b), a);
  assert.equal(v.parent(a), b);
  assert.deepEqual(Reflect.ownKeys(b), []);
  assert.equal(t.parent(a), null);
  assert.equal(v.hasChildren(a), false);
});
test("failed inserts leave the whole subtree intact", () => {
  const t = new Tree(),
    [a, b, c, d] = [{}, {}, {}, {}];
  t.appendChild(a, b);
  t.appendChild(b, c);
  t.insertAfter(c, d);
  assert.throws(() => t.insertBefore(c, b), /already/);
  assert.throws(() => t.appendChild(c, a), /ancestor/);
  assert.throws(() => t.insertAfter(d, a), /ancestor/);
  assert.throws(() => t.prependChild(a, a), /itself/);
  assert.equal(t.childrenCount(b), 2);
  assert.equal(t.lastInclusiveDescendant(a), d);
  assert.equal(t.compareTreePosition(a, d), 20);
  assert.equal(t.remove(b), b);
  assert.equal(t.compareTreePosition(c, a), 1);
  assert.equal(t.childrenCount(a), 0);
  t.appendChild(a, b);
  assert.equal(t.compareTreePosition(c, a), 10);
});
test("indexes survive head, middle and tail changes", () => {
  const t = new Tree(),
    r = {},
    a = Array.from({ length: 32 }, () => ({}));
  for (const item of a) t.appendChild(r, item);
  for (let i = 0; i < 200; i++) {
    const item = a.splice(i % a.length, 1)[0];
    t.remove(item);
    const at = (i * 13) % a.length;
    t.insertBefore(a[at], item);
    a.splice(at, 0, item);
    for (let j = a.length - 1; j >= 0; j--) assert.equal(t.index(a[j]), j);
    assert.equal(t.childrenCount(r), a.length);
  }
});
test("iteration looks ahead before the caller removes an item", () => {
  const t = new Tree(),
    r = {},
    a = Array.from({ length: 4 }, () => ({}));
  for (const item of a) t.appendChild(r, item);
  const it = t.childrenIterator(r, { reverse: true });
  assert.deepEqual(Object.keys(it), []);
  for (const x of a.toReversed()) {
    assert.equal(it.next().value, x);
    t.remove(x);
  }
  assert.deepEqual(it.next(), { done: true, value: r });
  assert.equal(t.firstChild(r), null);
  assert.equal(t.lastChild(r), null);
});
test("inclusive traversal, subtree boundaries and filtered arrays", () => {
  const [r, p, a, b, q] = Array.from("rpab", (id) => ({ id })).concat([
    { id: "q" },
  ]);
  const t = new Tree();
  t.appendChild(r, p);
  t.appendChild(r, q);
  t.appendChild(p, a);
  t.appendChild(p, b);
  const result = [r];
  assert.equal(
    t.treeToArray(p, {
      array: result,
      filter(n) {
        return n !== this;
      },
      thisArg: p,
    }),
    result,
  );
  assert.deepEqual(result, [r, a, b]);
  assert.equal(t.following(p, { skipChildren: true }), q);
  assert.equal(t.following(b, { root: p }), null);
  assert.equal(t.preceding(p, { root: p }), null);
  assert.deepEqual([...t.treeIterator(p, { reverse: true })], [b, a, p]);
  assert.deepEqual([...t.ancestorsIterator(a)], [a, p, r]);
  assert.equal(t.preceding(q), b);
});
test("deep trees traverse in both directions without recursion", () => {
  const t = new Tree(),
    root = {};
  let last = root;
  for (let i = 0; i < 25000; i++) last = t.appendChild(last, {});
  assert.equal(t.compareTreePosition(root, last), 20);
  assert.equal(t.treeToArray(root).length, 25001);
  assert.equal(t.treeIterator(root, { reverse: true }).next().value, last);
  assert.equal(t.ancestorsToArray(last).length, 25001);
});
