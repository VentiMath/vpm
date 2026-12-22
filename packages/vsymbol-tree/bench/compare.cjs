"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "symbol-tree",
  vpm = "vsymbol-tree";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
function create(line) {
  const Tree = load(line),
    t = new Tree(),
    root = { id: 0 };
  const nodes = [root];
  for (let i = 1; i < 341; i++)
    nodes.push(t.appendChild(nodes[(i - 1) >> 2], { id: i }));
  return { t, root, nodes };
}
const cases = [
  {
    name: "Parent lookup",
    make(line) {
      const { t, nodes } = create(line);
      let i = 0;
      return () => t.parent(nodes[85 + (i++ & 255)]);
    },
    validate(v) {
      assert.ok(v.id >= 21 && v.id <= 84);
    },
  },
  {
    name: "Direct child iteration",
    make(line) {
      const { t, nodes } = create(line);
      let i = 0;
      return () => {
        let count = 0;
        for (const child of t.childrenIterator(nodes[i++ & 63]))
          count += child.id;
        return count;
      };
    },
    validate(v) {
      assert.equal(v % 16, 10);
    },
  },
  {
    name: "Walk 341 nodes",
    make(line) {
      const { t, root } = create(line);
      return () => {
        let sum = 0;
        for (const n of t.treeIterator(root)) sum += n.id;
        return sum;
      };
    },
    validate(v) {
      assert.equal(v, 57970);
    },
  },
  {
    name: "Move last to first and read ranks",
    make(line) {
      const { t, root } = create(line);
      for (let i = 0; i < 60; i++) t.appendChild(root, {});
      return () => {
        t.prependChild(root, t.remove(t.lastChild(root)));
        return t.index(t.lastChild(root)) + t.childrenCount(root);
      };
    },
    validate(v) {
      assert.equal(v, 127);
    },
  },
  {
    name: "jsdom move and live children",
    make(line) {
      const ref = control.resolve(upstream);
      control(upstream);
      if (line === vpm) require.cache[ref].exports = load(line);
      const { JSDOM } = control("jsdom");
      assert.ok(
        control("jsdom/lib/jsdom/living/helpers/internal-constants.js")
          .domSymbolTree instanceof load(line),
      );
      const list = new JSDOM(
        "<ul>" + "<li>Entry</li>".repeat(12) + "</ul>",
      ).window.document.querySelector("ul");
      const children = list.children;
      return () => {
        list.prepend(list.lastChild);
        return children.length;
      };
    },
    validate(v) {
      assert.equal(v, 12);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
