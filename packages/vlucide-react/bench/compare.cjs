"use strict";
process.env.NODE_ENV = "production";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.join(__dirname, ".."),
  fixture = "../../scripts/lucide-react-conformance";
const { createRequire } = require("node:module");
const peer = createRequire(path.resolve(root, fixture, "package.json"));
const h = peer("react").createElement,
  render = peer("react-dom/server").renderToStaticMarkup;
const { load } = peer("./build.cjs");
let icons;
function scenario(name, items) {
  return {
    name,
    make(line) {
      icons ??= load(line);
      return () =>
        render(items.map(([n, props]) => h(icons[n], { key: n, ...props })));
    },
    validate(html) {
      assert.equal(html.match(/<svg /g).length, items.length);
      assert.equal(html.match(/aria-hidden="true"/g).length, items.length);
      assert.doesNotMatch(html, /NaN|Infinity/);
      assert.ok(html.includes('width="' + items[0][1].size + '"'));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "lucide-app",
    vpm: "vpm",
    cases: [
      scenario("Quest star SSR", [
        [
          "Star",
          {
            size: 14,
            fill: "currentColor",
            className: "cq-star",
            "aria-hidden": true,
          },
        ],
      ]),
      scenario("Reader arrows SSR", [
        ["ChevronLeftIcon", { size: "1em", "aria-hidden": true }],
        ["ChevronRightIcon", { size: "1em", "aria-hidden": true }],
      ]),
      scenario("Scratch pad SSR", [
        ["Circle", { size: 16, color: "#9065dd", fill: "#9065dd" }],
        ["Eraser", { size: 16 }],
        ["Undo2", { size: 16 }],
        ["Trash2", { size: 16 }],
      ]),
    ],
    files: [
      "index.mjs",
      "draw.cjs",
      "icons",
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      ...["build.cjs", "package-lock.json", "names.cjs"].map(
        (n) => fixture + "/" + n,
      ),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
