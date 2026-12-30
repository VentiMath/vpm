"use strict";
const assert = require("node:assert/strict");
const { build, load } = require("./build.cjs");
const names = require("./names.cjs");
const { createElement: h } = require("react");
const { renderToStaticMarkup: render } = require("react-dom/server");
const mode = process.env.NODE_ENV || "production";
const single = build("vpm", mode, false, ["ChevronLeftIcon"]);
const used = single.files.filter((f) => f.includes("/vlucide-react/icons/"));
assert.equal(used.length, 1);
assert.ok(used[0].endsWith("/ChevronLeft.cjs"));
const [app, latest, ours] = ["lucide-app", "lucide-react", "vpm"].map((name) =>
  load(name, mode),
);
function attrs(icon, props) {
  const tag = render(h(icon, props)).match(/^<svg ([^>]+)>/)[1];
  return Object.fromEntries(
    Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, name, value]) => [
      name,
      value,
    ]),
  );
}
const cases = [
  {},
  { size: 14, className: "cq-star", fill: "currentColor", "aria-hidden": true },
  { size: 16, color: "#9746b6", fill: "#9746b6" },
  { size: "1em", "aria-hidden": true },
  { size: 18, strokeWidth: 1.5, className: "action small" },
  { className: "accent", "aria-label": "Share", role: "img" },
  {
    size: 32,
    width: 18,
    height: 24,
    stroke: "navy",
    color: "teal",
    strokeWidth: 2,
  },
  {
    size: 20,
    style: { color: "orange" },
    "data-state": "ready",
    "aria-hidden": false,
  },
];
for (const name of names) {
  assert.equal(ours[name].displayName, latest[name].displayName);
  for (const props of cases) {
    const reference = attrs(latest[name], props),
      actual = attrs(ours[name], props);
    assert.deepEqual(actual, reference, name + " current");
    // 1.94.0 changed some built-in aliases. Compare caller classes independently.
    const strip = (o) => ({
      ...o,
      class: o.class.split(" ").filter((c) => !c.startsWith("lucide-")),
    });
    assert.deepEqual(
      strip(actual),
      strip(attrs(app[name], props)),
      name + " app",
    );
  }
}
const sized = { size: 32, width: 18, height: 24, absoluteStrokeWidth: true };
assert.deepEqual(attrs(ours.X, sized), attrs(latest.X, sized));
assert.equal(attrs(ours.X, sized)["stroke-width"], String(48 / 18));
assert.equal(attrs(app.X, sized)["stroke-width"], "1.5");
assert.equal(new Set(names.map((n) => ours[n])).size, 94);
assert.equal(ours.X, ours.XIcon);
assert.equal(ours.Globe2.displayName, "Earth");
assert.notEqual(ours.PenLine, ours.PencilLine);
assert.equal(ours.ChevronRight, ours.ChevronRightIcon);
for (const size of ["1em", "100%", 0, 16, "32"]) {
  const p = { size, absoluteStrokeWidth: true };
  assert.deepEqual(attrs(ours.Check, p), attrs(latest.Check, p));
  assert.doesNotMatch(attrs(ours.Check, p)["stroke-width"], /NaN|Infinity/);
}
assert.equal(
  attrs(ours.X, { className: "lucide-x  selected selected" }).class,
  "lucide lucide-x selected",
);
const title = h("title", { key: "label" }, "Close");
assert.ok(!("aria-hidden" in attrs(ours.X, { children: title })));
assert.equal(
  attrs(ours.X, { children: title, "aria-hidden": true })["aria-hidden"],
  "true",
);
console.log(
  mode,
  cases.length * names.length,
  "SVG comparisons per control, one-glyph bundle, aliases, stroke scaling and accessible title passed.",
);
