"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

// Share the application's existing mappings. Do not introduce another
// set of URLs for the same four tarballs through Tailwind.
const helpers = require("../release-verification/2026-12-29-build.json")
  .releases.find((r) => r.tag === "vbabel-core-8.1.9-r2").helpers;
const names = ["vsourcemap-codec", "vgen-mapping", "vtrace-mapping", "vresolve-uri"];
const entries = names.map((name) => {
  const pin = helpers.find((p) => p.package === name);
  assert.match(pin.archiveSha256, /^[a-f0-9]{64}$/);
  return [name, pin.url];
});
const pins = Object.fromEntries(entries);
// vresolve-uri is already pinned transitively by vtrace-mapping.
const externalPins = Object.fromEntries(entries.filter(([k]) => k !== "vresolve-uri"));

function check(dir, manager) {
  const lock = fs.readFileSync(
    path.join(dir, manager === "npm" ? "package-lock.json" : "bun.lock"),
    "utf8",
  );
  for (const [name, url] of entries) assert.ok(lock.includes(url), name);

  const root = createRequire(path.join(dir, "package.json"));
  const adapter = createRequire(root.resolve("vtailwindcss-node"));
  const remap = createRequire(adapter.resolve("vremapping"));
  const magic = createRequire(adapter.resolve("vmagic-string"));
  const generate = createRequire(remap.resolve("vgen-mapping"));
  const trace = createRequire(remap.resolve("vtrace-mapping"));
  assert.equal(generate.resolve("vtrace-mapping"), remap.resolve("vtrace-mapping"));
  for (const consumer of [generate, trace]) {
    assert.equal(consumer.resolve("vsourcemap-codec"), magic.resolve("vsourcemap-codec"));
  }
  for (const [consumer, name] of [
    [remap, "vgen-mapping"], [remap, "vtrace-mapping"],
    [magic, "vsourcemap-codec"], [trace, "vresolve-uri"],
  ]) {
    const file = consumer.resolve(name);
    const meta = JSON.parse(fs.readFileSync(path.join(path.dirname(file), "package.json")));
    assert.equal(meta.name, name);
    assert.ok(pins[name].endsWith("/" + name + "-" + meta.version + ".tgz"));
    for (const [child, spec] of Object.entries(meta.dependencies ?? {})) {
      assert.equal(spec, pins[child], name + " → " + child);
    }
  }
}
module.exports = { externalPins, check };
