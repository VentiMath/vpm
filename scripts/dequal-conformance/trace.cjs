"use strict";
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
function library(name, lite = true) {
  if (name === "dequal") return require(lite ? "dequal/lite" : "dequal").dequal;
  if (process.env.VPM_DEQUAL_INSTALL)
    return createRequire(
      path.resolve(process.env.VPM_DEQUAL_INSTALL, "package.json"),
    )(lite ? "vdequal/lite" : "vdequal").dequal;
  return require("../../packages/vdequal/" + (lite ? "lite" : "index") + ".cjs")
    .dequal;
}
// Load each variant in a fresh process. Capture the actual inputs, including
// shared object identities. Instrumentation is removed before benchmarking.
function trace(compare) {
  const target = require("dequal/lite");
  const saved = target.dequal;
  const setup = [],
    lookups = [];
  let destination = setup;
  target.dequal = (a, b) => {
    const result = compare(a, b);
    destination.push([a, b, result]);
    return result;
  };
  try {
    const { elementRoles } = require("aria-query");
    destination = lookups;
    const entries = elementRoles.entries();
    const probes = entries.map(([key]) =>
      elementRoles.get(structuredClone(key)),
    );
    assert.equal(probes.length, 113);
    assert.equal(setup.length, 6328);
    assert.equal(lookups.length, 329);
    return { setup, lookups, entries, probes };
  } finally {
    target.dequal = saved;
  }
}
module.exports = { library, trace };
