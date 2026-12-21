"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { workload, implementation } = require("./workload.cjs");
const app = process.env.VPM_STYLES_ROOT;

// Only 7.x provides offsets for selector branches. Compare these against
// 7.x independently while checking all token offsets against both releases.
function shape(node, branches) {
  if (node.type === "selector") branches.push(node.sourceIndex);
  return [
    node.type,
    node.value,
    node.type === "selector" ? undefined : node.sourceIndex,
    node.spaces.before,
    node.spaces.after,
    node.attribute,
    node.operator,
    node.quoteMark,
    node.insensitive,
    node.nodes?.map((child) => {
      assert.equal(child.parent, node);
      return shape(child, branches);
    }),
  ];
}

const extra = [
  "ol > li::marker, ul > li::marker",
  "p::before, blockquote > p::after",
  ".first::after, .second",
  ':is(article, section) > a[href*="a,b::after"]::before',
  "button::part(tab)::after, a::part(tab)::after",
  "a:hover::before , b:first-child::before",
  ".group\\,label:not([hidden], :is(a, b))::after",
  "a::before/**/",
  "::before, ::before",
  'ol[type="a" s]::marker',
];
async function sample(line, plugin) {
  const { css, selectors, candidateCount, extract, parser } = await workload(
    line,
    plugin,
    app,
  );
  const unique = [...new Set(selectors.concat(extra))];
  const ast = parser();
  const branches = [];
  const samples = unique.map((s) => {
    const root = ast.astSync(s);
    assert.equal(String(root), s);
    return [s, shape(root, branches), extract(s)];
  });
  process.stdout.write(
    JSON.stringify({ selectors, css, samples, branches, candidateCount }),
  );
}
function run() {
  const lines = ["postcss-selector-parser", "selector-current", "vpm"];
  for (const plugin of app
    ? ["@tailwindcss/typography"]
    : ["@tailwindcss/typography", "typography-current"]) {
    const [base, current, actual] = lines.map((line) =>
      JSON.parse(
        execFileSync(process.execPath, [__filename, line, plugin], {
          encoding: "utf8",
          timeout: 60000,
          maxBuffer: 8 * 1024 * 1024,
        }),
      ),
    );
    assert.match(actual.css, /\.prose-sm/);
    assert.ok(actual.css.includes("prose-invert"));
    assert.ok(base.branches.every((i) => i === null));
    assert.deepEqual(actual.branches, current.branches);
    for (const expected of [base, current]) {
      assert.deepEqual(actual.selectors, expected.selectors);
      assert.equal(actual.samples.length, expected.samples.length);
      for (const [i, item] of actual.samples.entries())
        assert.deepEqual(item, expected.samples[i], item[0]);
      assert.ok(actual.css === expected.css, "Generated stylesheet changed");
    }
    console.log(
      plugin,
      actual.candidateCount,
      "candidates,",
      actual.selectors.length,
      "calls,",
      new Set(actual.selectors).size,
      "distinct selectors,",
      Buffer.byteLength(actual.css),
      "identical CSS bytes against both controls",
    );
  }
  const parsers = lines.map((line) => implementation(line)());
  let count = 0;
  for (const subject of [
    "a",
    "*",
    "ol[type='A' s]",
    ".nav\\:link",
    "#row\\,x",
    "&",
    "[data-k~=lead]",
    '[title="a,b" i]',
    ":where(h1, h2)",
  ]) {
    for (const join of [
      "",
      " > li",
      " + b",
      " ~ *",
      " code",
      "  span",
      ":is(em, strong)",
    ]) {
      for (const ending of [
        "",
        ":first-child",
        "::marker",
        "::before",
        ":not(.a, [x])::after",
        "::part(tab)::before",
      ]) {
        for (const last of [
          "",
          ", b::before",
          ", .a, p:hover",
          ", :is(b, c)::marker",
        ]) {
          const s = subject + join + ending + last;
          const trees = parsers.map((p) => p.astSync(s));
          const offsets = [[], [], []];
          const views = trees.map((tree, i) => shape(tree, offsets[i]));
          assert.ok(offsets[0].every((i) => i === undefined));
          assert.deepEqual(offsets[2], offsets[1], s);
          assert.deepEqual(views[2], views[0], s);
          assert.deepEqual(views[2], views[1], s);
          for (const tree of trees) {
            for (const sel of tree.nodes)
              if (sel.last?.type === "pseudo") sel.last.remove();
          }
          for (const tree of trees.slice(0, 2))
            assert.equal(String(trees[2]), String(tree), s);
          count++;
        }
      }
    }
  }
  console.log(
    count,
    "generated selector trees and removal results matched both controls",
  );
}
if (process.argv[2])
  sample(process.argv[2], process.argv[3]).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
else run();
