"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const Tree = require(directory("vsymbol-tree")),
  Original = require("symbol-tree");
assert.deepEqual(Tree.TreePosition, Original.TreePosition);
const trees = [new Original("fixture"), new Tree("fixture")];
const items = Array.from({ length: 160 }, (_, id) => ({ id }));
let seed = 17,
  checks = 0;
function roll(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
function pick() {
  return items[roll(items.length)];
}
function check(fn) {
  const expected = fn(trees[0]),
    actual = fn(trees[1]);
  if (Array.isArray(expected)) {
    assert.equal(actual.length, expected.length);
    for (let i = 0; i < expected.length; i++)
      assert.equal(actual[i], expected[i]);
  } else assert.equal(actual, expected);
  ++checks;
}
for (const obj of items) check((t) => t.initialize(obj));
const navigate = [
  "hasChildren",
  "firstChild",
  "lastChild",
  "previousSibling",
  "nextSibling",
  "parent",
  "lastInclusiveDescendant",
  "index",
  "childrenCount",
];
for (let edit = 0; edit < 5000; edit++) {
  const child = pick(),
    ref = pick(),
    method = roll(4);
  check((t) => t.remove(child));
  const parent = method < 2 ? ref : trees[0].parent(ref);
  if (parent && !trees[0].ancestorsToArray(parent).includes(child)) {
    const op = ["appendChild", "prependChild", "insertBefore", "insertAfter"][
      method
    ];
    check((t) => t[op](ref, child));
  }
  const x = pick(),
    y = pick();
  for (const item of [child, ref, x])
    for (const name of navigate) check((t) => t[name](item));
  const ancestors = trees[0].ancestorsToArray(x);
  const root = ancestors[roll(ancestors.length)];
  check((t) => t.compareTreePosition(x, y));
  check((t) => t.compareTreePosition(ref, child));
  check((t) => t.preceding(x, { root }));
  check((t) => t.following(x, { root }));
  check((t) => t.following(x, { root, skipChildren: true }));
  if (edit % 10 === 0) {
    for (const name of ["tree", "children", "ancestors"]) {
      check((t) =>
        t[name + "ToArray"](root, {
          array: [child],
          thisArg: ref,
          filter(v) {
            return v !== this && v.id % 3 !== 1;
          },
        }),
      );
      check((t) => [...t[name + "Iterator"](root)]);
      if (name !== "ancestors")
        check((t) => [...t[name + "Iterator"](root, { reverse: true })]);
    }
    check((t) => [...t.previousSiblingsIterator(x)]);
    check((t) => [...t.nextSiblingsIterator(x)]);
  }
}
for (const x of items)
  for (const y of items) check((t) => t.compareTreePosition(x, y));
// Node implementations must use the packed replacement throughout the window.
require.cache[require.resolve("symbol-tree")].exports = Tree;
const { JSDOM } = require("jsdom");
const {
  domSymbolTree,
} = require("jsdom/lib/jsdom/living/helpers/internal-constants.js");
assert.ok(domSymbolTree instanceof Tree);
const w = new JSDOM("<main><p>one</p><p>two</p></main><aside></aside>").window;
try {
  const doc = w.document,
    main = doc.querySelector("main"),
    aside = doc.querySelector("aside");
  const [one, two] = main.children;
  const live = main.getElementsByTagName("p");
  const range = doc.createRange();
  range.selectNodeContents(main);
  assert.equal(range.toString(), "onetwo");
  const it = doc.createNodeIterator(main, w.NodeFilter.SHOW_ELEMENT);
  assert.equal(it.nextNode(), main);
  assert.equal(it.nextNode(), one);
  aside.append(one);
  assert.equal(it.nextNode(), two);
  assert.equal(live.length, 1);
  assert.equal(range.toString(), "two");
  const part = doc.createDocumentFragment();
  part.append(one, doc.createElementNS("http://www.w3.org/2000/svg", "svg"));
  main.prepend(part);
  assert.equal(live.length, 2);
  assert.equal(live[0], one);
  assert.equal(one.compareDocumentPosition(two), 4);
  assert.equal(main.contains(aside), false);
  const shadow = aside.attachShadow({ mode: "open" });
  shadow.append(doc.createElement("slot"));
  aside.append(two);
  assert.deepEqual(shadow.firstChild.assignedNodes(), [two]);
  assert.equal(doc.querySelectorAll("p").length, 2);
  const copy = main.cloneNode(true);
  assert.equal(copy.outerHTML, main.outerHTML);
  assert.ok(one.compareDocumentPosition(copy) & 1);
} finally {
  w.close();
}
console.log(
  checks,
  "symbol-tree comparisons and jsdom range, iterator, live collection and shadow checks passed",
);
