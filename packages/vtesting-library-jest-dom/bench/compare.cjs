"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "@testing-library/jest-dom",
  vpm = "vtesting-library-jest-dom";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const urls = [
  "/apps/contests/usamo/winners/1997",
  "https://example.com/imo",
  "/apps/contests/people/314000020",
];
const echo = (value) => value;
// Both controls have working, identical formatters. Comparing a thrown
// formatter error with a completed diagnostic would not measure the same work.
const ctx = {
  equals: Object.is,
  utils: {
    matcherHint: echo,
    printExpected: JSON.stringify,
    printReceived: JSON.stringify,
    stringify: JSON.stringify,
    EXPECTED_COLOR: echo,
    RECEIVED_COLOR: echo,
  },
};
const cases = [
  "Three contest links",
  "Absent title",
  "Wrong link report",
  "Missing title report",
].map((name, i) => ({
  name,
  make(line) {
    const api =
      line === upstream
        ? control(upstream + "/matchers")
        : require("../matchers.cjs");
    const attr = api.toHaveAttribute.bind(ctx);
    const d = new (control("jsdom").JSDOM)().window.document;
    const [a, b, c] = urls.map((url) => {
      const el = d.createElement("a");
      el.setAttribute("href", url);
      return el;
    });
    switch (i) {
      case 0:
        return () =>
          attr(a, "href", urls[0]).pass &&
          attr(b, "href", urls[1]).pass &&
          attr(c, "href", urls[2]).pass;
      case 1:
        return () => attr(a, "title").pass;
      case 2:
        return () =>
          attr(a, "href", "/apps/contests/usamo/winners/1998").message();
      case 3:
        return () => attr(a, "title", "Related person").message();
    }
  },
  validate(value) {
    if (i < 2) assert.equal(value, i === 0);
    else if (i === 2) {
      assert.match(value, /1997/);
      assert.match(value, /1998/);
    } else {
      assert.match(value, /title/);
      assert.match(value, /Related person/);
    }
  },
}));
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
      fixture + "caller.cjs",
      fixture + "package-lock.json",
      "matchers.cjs",
      "../vredent/index.cjs",
      "../vstrip-indent/index.cjs",
      "../vmin-indent/index.cjs",
      "../vindent-string/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
