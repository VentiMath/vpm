"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  default: resolve,
  isRequired,
  filterItems,
  getInclusionReasons,
  prettifyTargets,
  isBrowsersQueryValid,
} = require("vbabel-helper-compilation-targets");
const opts = { ignoreBrowserslistConfig: true };
test("production browser floors include the oldest mobile buckets", () => {
  const input = { browsers: [">0.2%", "not dead", "not op_mini all"] };
  const a = resolve(input, opts);
  assert.deepEqual(prettifyTargets(a), {
    chrome: "109",
    edge: "156",
    firefox: "121",
    ios: "16.6",
    opera: "139",
    opera_mobile: "80",
    safari: "17.6",
    samsung: "30",
  });
  a.ios = "99.0.0";
  assert.equal(resolve(input, opts).ios, "16.6.0");
  assert.equal(
    isRequired("transform-optional-chaining", resolve(input, opts)),
    false,
  );
  assert.equal(
    isRequired("transform-explicit-resource-management", resolve(input, opts)),
    true,
  );
});
test("query minimums, runtime overrides and module floors are independent", () => {
  const browsers = "chrome 101, and_chr 60, ie_mob 10, safari tp, ios 9";
  assert.deepEqual(resolve({ browsers }, opts), {
    chrome: "60.0.0",
    ie: "10.0.0",
    safari: "tp",
    ios: "9.0.0",
  });
  assert.deepEqual(resolve({ browsers, esmodules: true }, opts), {
    chrome: "61.0.0",
    ios: "10.3.0",
    safari: "tp",
  });
  assert.equal(
    resolve({ browsers, chrome: "110.1.2" }, opts).chrome,
    "110.1.2",
  );
  assert.equal(resolve({ browsers }, opts).chrome, "60.0.0");
  assert.equal(resolve({ node: "current" }, opts).node, process.versions.node);
  assert.deepEqual(resolve({}, opts), {});
  assert.deepEqual(resolve({ browsers: [] }), {});
  assert.equal(resolve({ esmodules: true }, opts).ios, "10.3.0");
});
test("report a missing preview threshold without passing tp to a semver parser", () => {
  const targets = { safari: "tp" };
  const row = {
    current: { safari: "27" },
    preview: { safari: "tp" },
    missing: { chrome: "110" },
  };
  assert.deepEqual(getInclusionReasons("current", targets, row), {});
  assert.deepEqual(getInclusionReasons("preview", targets, row), {});
  assert.deepEqual(getInclusionReasons("missing", targets, row), targets);
  assert.equal(isRequired("missing", targets, { compatData: row }), true);
  assert.deepEqual(getInclusionReasons("preview", { safari: "27.1.0" }, row), {
    safari: "27.1",
  });
});
test("transform and syntax flags, numeric thresholds and explicit exclusions", () => {
  const list = {
    a: { chrome: "100.10" },
    b: { chrome: "100.2" },
    c: { chrome: "99" },
    d: {},
  };
  const included = new Set(["c", "d"]),
    excluded = new Set(["d", "skip"]);
  const targets = { android: "100.9.0" };
  assert.deepEqual(
    [
      ...filterItems(
        list,
        included,
        excluded,
        targets,
        ["extra", "skip"],
        ["c"],
        new Map([["b", "syntax"]]),
      ),
    ],
    ["a", "syntax", "c", "extra"],
  );
  assert.deepEqual(getInclusionReasons("a", targets, list), {
    android: "100.9",
  });
  assert.equal(isRequired("a", {}, { compatData: list }), true);
  assert.equal(
    isRequired("a", { chrome: "100.10.0-beta.1" }, { compatData: list }),
    true,
  );
});
test("reject malformed browser sets, unrecognized targets and invalid versions", () => {
  for (const q of [null, 1, [3], ["last 2 versions", {}]]) {
    assert.equal(isBrowsersQueryValid(q), false);
    assert.throws(() => resolve({ browsers: q }, opts), TypeError);
  }
  for (const input of [
    { chrom: "120" },
    { constructor: "1" },
    { firefox: "tp" },
    { node: "24.1.2.3" },
    { safari: "current" },
  ])
    assert.throws(() => resolve(input, opts), TypeError);
});
