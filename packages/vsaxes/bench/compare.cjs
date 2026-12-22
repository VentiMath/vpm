"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "saxes",
  vpm = "vsaxes";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const svg = require("../../vlx")
  .createRenderer({ cacheEntries: 1 })
  .renderMath("\\frac{a+b}{2}", { display: true, fontSize: 24 }).svg;
const cases = [
  ["XML fragment", '<g xmlns="urn:ink" a="2"><p>milk &amp; tea</p></g>', 2],
  ["VLX formula", svg, (svg.match(/<[A-Za-z]/g) || []).length],
].map(([name, source, expected]) => ({
  name,
  make(line) {
    const { SaxesParser } = load(line);
    return () => {
      const p = new SaxesParser({ xmlns: true });
      let count = 0;
      p.on("opentag", () => count++);
      p.write(source).close();
      return count;
    };
  },
  validate(x) {
    assert.equal(x, expected);
  },
}));
cases.push({
  name: "jsdom VLX DOMParser",
  make(line) {
    control(upstream);
    require.cache[control.resolve(upstream)].exports = load(line);
    const w = new (control("jsdom").JSDOM)("").window;
    const p = new w.DOMParser();
    return () =>
      p.parseFromString(svg, "image/svg+xml").documentElement.localName;
  },
  validate(s) {
    assert.equal(s, "svg");
  },
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "../vxmlchars/index.cjs",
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
