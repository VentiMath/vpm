"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const versions = require("velectron-to-chromium/versions");
test("line keys stay ordered, including a two-digit minor", () => {
  const keys = Object.keys(versions);
  assert.equal(keys.length, 297);
  assert.equal(keys[0], "0.20");
  assert.equal(keys.at(-1), "46.0");
  assert.equal(keys[keys.indexOf("37.9") + 1], "37.10");
  assert.notEqual(keys.indexOf("37.10"), keys.indexOf("37.1"));
  assert.equal(versions["41.0"], "146");
  assert.equal(versions["46.0"], "160");
  assert.equal(versions["41.0.0"], undefined);
  assert.equal(versions["41.99"], undefined);
});
test("the last build can raise or lower the Chromium major", () => {
  assert.equal(versions["0.21"], "41");
  assert.equal(versions["1.4"], "53");
});
test("the 2.1 line exists only as a historical unsupported build", () => {
  assert.equal(versions["2.1"], "61");
});
test("root and version entry points expose one forward map", async () => {
  const esm = await import("velectron-to-chromium");
  assert.equal(esm.versions, versions);
  assert.equal(require("velectron-to-chromium").versions, versions);
  assert.equal(
    (await import("velectron-to-chromium/versions")).default,
    versions,
  );
});
