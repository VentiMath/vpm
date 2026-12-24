"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/postcss-conformance/";
const site = require(path.join(root, fixture, "node_modules/postcss")),
  candidate = require("../index.cjs");
const upstream = "postcss",
  vpm = "vpostcss";
const sheet = (n) =>
  Array.from(
    { length: n },
    (_, i) =>
      ".round-" +
      i +
      " { color: var(--ink); width: calc(100% - 1em); background: url(./flag-" +
      i +
      ".svg) center; }\n",
  ).join("");
const plugin = {
  postcssPlugin: "asset-urls",
  Once(root) {
    const pending = [];
    root.walkDecls((d) => {
      if (d.value.includes("url("))
        pending.push(
          Promise.resolve(d.value.replace("url(./", "url(/assets/")).then(
            (value) => {
              d.value = value;
            },
          ),
        );
    });
    return Promise.all(pending);
  },
};
const options = { from: "/demo/src/view.css", to: "/demo/dist/app.css" };
const cases = [
  ["Parse and print", sheet(24), "parse"],
  ["Four asset URLs", sheet(4), "assets"],
  [
    "Nested styles and 96 URLs",
    "@media (min-width: 48em) {\n" + sheet(96) + "}",
    "assets",
  ],
  ["Source map with URLs", sheet(16), "map"],
].map(([name, css, kind]) => {
  const opts =
    kind === "map"
      ? { ...options, map: { inline: false, annotation: false } }
      : options;
  const expected =
    kind === "parse" ? css : css.replaceAll("url(./", "url(/assets/");
  const map =
    kind === "map"
      ? site([
          {
            postcssPlugin: "control",
            Declaration(d) {
              d.value = d.value.replace("url(./", "url(/assets/");
            },
          },
        ])
          .process(css, opts)
          .map.toJSON()
      : null;
  return {
    name,
    async: kind !== "parse",
    make(line) {
      const p = line === upstream ? site : candidate;
      return kind === "parse"
        ? () => p.parse(css, opts).toString()
        : () => p([plugin]).process(css, opts);
    },
    validate(result) {
      a.equal(kind === "parse" ? result : result.css, expected);
      if (map) a.deepEqual(result.map.toJSON(), map);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "tree.cjs",
      "parse.cjs",
      "output.cjs",
      "processor.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      ...require("node:fs")
        .readdirSync(path.join(root, "../vsource-map-js"))
        .filter((f) => f.endsWith(".cjs"))
        .sort()
        .map((f) => "../vsource-map-js/" + f),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
