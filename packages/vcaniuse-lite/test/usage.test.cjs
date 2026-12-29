"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { agents, feature, region } = require("vcaniuse-lite");
test("version slots keep previews separate from released versions", () => {
  assert.equal(Object.keys(agents).length, 19);
  assert.equal(
    Object.values(agents).reduce(
      (n, b) => n + b.versions.filter(Boolean).length,
      0,
    ),
    728,
  );
  assert.deepEqual(agents.safari.versions.slice(-4), [
    "27.3",
    "27.4",
    "TP",
    null,
  ]);
  assert.deepEqual(agents.chrome.versions.slice(-4), [
    "159",
    "160",
    "161",
    "162",
  ]);
  assert.deepEqual(agents.ie.versions.slice(-4), ["11", null, null, null]);
  assert.equal(agents.chrome.release_date["160"], null);
  assert.equal(agents.chrome.release_date["159"], 1796688000);
  assert.equal(agents.chrome.usage_global["158"], 3.27925);
  assert.equal(agents.edge.prefix_exceptions["12"], "ms");
  assert.equal(agents.op_mini.versions.at(-4), "all");
});
test("feature runs cover every browser or an explicit subset", () => {
  const packed = { A: " ".repeat(19), B: 2, C: "Demo", D: true };
  const all = feature(packed);
  assert.equal(all.stats.chrome["159"], "y");
  assert.equal(all.stats.op_mini.all, "y");
  assert.equal(all.status, "rec");
  const chrome = feature({ ...packed, A: { D: "!" } });
  assert.deepEqual(Object.keys(chrome.stats), ["chrome"]);
  assert.equal(chrome.stats.chrome["159"], "n");
});
test("regional null runs stay distinct from zero usage", () => {
  const data = region(" " + "~".repeat(19));
  assert.equal(data.firefox["2"], 0);
  assert.equal(data.firefox["3"], null);
  assert.equal(data.and_chr["0"], null);
});
test("reject invalid digits, truncated or oversized runs and surplus records", () => {
  for (const bad of [
    "",
    "\u0000",
    '"',
    "\\",
    "~".repeat(20),
    "}",
    "~".repeat(18),
    "z".repeat(40),
    "Z".repeat(60),
  ]) {
    assert.throws(() => region(bad), RangeError);
  }
  for (const bad of [
    "!",
    '"',
    " ".repeat(20),
    " ".repeat(18),
    "{!",
    "!~~~",
    { A: "!~~" },
    { Z: "!" },
  ]) {
    assert.throws(() => feature({ A: bad, B: 2, C: "Demo" }), RangeError);
  }
});
test("Browserslist entry points and ESM see one set of tables", async () => {
  const esm = await import("vcaniuse-lite");
  assert.equal(esm.agents, agents);
  assert.equal(require("vcaniuse-lite/dist/unpacker/agents").agents, agents);
  assert.equal(require("vcaniuse-lite/dist/unpacker/feature").default, feature);
  assert.equal(require("vcaniuse-lite/dist/unpacker/region").default, region);
});
