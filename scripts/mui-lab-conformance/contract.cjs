"use strict";
const assert = require("node:assert/strict");
const { build } = require("./build.cjs");
const cases = [
  { view: "grid", items: [] },
  {
    view: "grid",
    options: { component: "section", classes: { root: "cards" } },
  },
  { view: "grid" },
  {
    view: "grid",
    options: { sequential: true, columns: [1, 2, 3], spacing: 0 },
  },
  {
    view: "grid",
    items: [0, 1],
    options: {
      columns: 4,
      defaultColumns: 4,
      defaultSpacing: 2,
      defaultHeight: 220,
    },
  },
  {
    view: "grid",
    options: { defaultColumns: 3, defaultSpacing: 2, defaultHeight: 400 },
  },
  ...["right", "left", "alternate", "alternate-reverse"].flatMap((position) =>
    [true, false].map((opposite) => ({
      view: "feed",
      position,
      opposite,
      app: !opposite,
    })),
  ),
];
function structure(html) {
  return html
    .replace(/<style\b[^>]*>.*?<\/style>/gs, "")
    .replace(/ css-[\w-]+/g, "");
}
let count = 0;
const candidate = require(build("vpm"));
for (const name of ["app", "current"]) {
  const control = require(build(name));
  for (const input of cases) {
    for (const method of ["render", "bare"]) {
      const left = structure(candidate[method](input)),
        right = structure(control[method](input));
      assert.equal(left, right, JSON.stringify({ name, method, input }));
      assert.match(
        left,
        input.view === "feed" ? /MuiTimelineContent-root/ : /MuiMasonry-root/,
      );
      count++;
    }
  }
}
console.log(
  count,
  "matching server trees after removing generated style tags and hashes",
);
