"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { brotliDecompressSync } = require("node:zlib");
const { execFileSync, spawnSync } = require("node:child_process");
const install = process.env.VPM_LEAF_INSTALL;
const name = "vastryxdesign-cli";
const root = install
  ? path.join(install, "node_modules", name)
  : path.resolve(__dirname, "../../packages", name);
const api = require(root),
  meta = require(path.join(root, "package.json"));
assert.deepEqual(meta.bin, { [name]: "./bin.cjs" });
const bin = path.resolve(root, meta.bin[name]);
const reference = path.join(
  __dirname,
  "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
const catalog = {};
const hashes = require("./catalog-sha256.json");
assert.deepEqual(
  hashes,
  require(path.join(root, "PROVENANCE.json")).data.sha256,
);
for (const [section, hash] of Object.entries(hashes)) {
  const data = brotliDecompressSync(
    fs.readFileSync(path.join(root, section + ".br")),
  );
  assert.equal(createHash("sha256").update(data).digest("hex"), hash);
  catalog[section] = JSON.parse(data);
}
const format = require(path.join(root, "text.cjs"));
for (const [command, entries] of [
  ["component", catalog.components],
  ["hook", catalog.hooks],
  ["docs", catalog.catalog.routes],
  ["template", catalog.catalog.templates],
]) {
  for (const row of entries) {
    const result = api.query(command, [row.id || row.name]);
    const rendered = format(result);
    assert.ok(rendered.length);
    assert.doesNotMatch(rendered, /\[object Object\]/);
  }
}
function run(file, args) {
  return execFileSync(process.execPath, [file, ...args], {
    cwd: __dirname,
    encoding: "utf8",
    maxBuffer: 8 << 20,
    timeout: 30000,
  });
}
const paired = [
  "component",
  "component Button",
  "component Table Stack",
  "component Button --props",
  "hook useImperativeAlertDialog",
  "docs tokens",
  "docs tokens/tokens-spacing",
  "docs color",
  "template",
  "template dashboard --skeleton",
  "template ButtonWithEndSlot --skeleton",
];
for (const cmd of paired) {
  const args = ["--json", ...cmd.split(" ")];
  const actual = JSON.parse(run(bin, args));
  const origin = JSON.parse(run(reference, args));
  assert.equal(actual.type, origin.type, cmd);
  // Astryx on Bun adds a back link that its Node 24 catalog lacks.
  // Check both exact values and compare everything else.
  if (cmd === "docs color" && origin.data.links.previous !== undefined) {
    assert.equal(origin.data.links.previous, "astryx docs illustrations");
    assert.equal(actual.data.links.previous, undefined);
    delete origin.data.links.previous;
  }
  // The two equally titled Banner recipes swap positions on Bun.
  if (cmd === "template") {
    const order = (a, b) =>
      a.name === b.name && a.name === "Banner — Statuses"
        ? a.id.localeCompare(b.id)
        : 0;
    const banners = (rows) =>
      rows.filter((x) => x.name === "Banner — Statuses");
    const expected = banners(origin.data).sort(order);
    assert.deepEqual(banners(actual.data).sort(order), expected);
    origin.data = origin.data.map((x) =>
      x.name === "Banner — Statuses" ? expected.shift() : x,
    );
    const ours = banners(actual.data).sort(order);
    actual.data = actual.data.map((x) =>
      x.name === "Banner — Statuses" ? ours.shift() : x,
    );
  }
  assert.deepEqual(actual.data, origin.data, cmd);
}
assert.match(run(bin, ["--help"]), /vastryxdesign-cli/);
assert.equal(run(bin, ["--version"]).trim(), "0.7.36");
for (const cmd of ["theme", "template"])
  assert.equal(JSON.parse(run(bin, ["--json", cmd, "--help"])).type, "help");
assert.match(
  run(bin, ["docs", "tokens"]),
  /vastryxdesign-cli docs tokens\/tokens-color/,
);
const result = JSON.parse(
  run(bin, ["build", "contest results table", "--json"]),
);
assert(result.data.domain.some((x) => x.name === "Table"));
assert.equal(
  JSON.parse(run(bin, ["search", "Table", "--json", "--limit", "1"])).data
    .results[0].name,
  "Table",
);
for (const cmd of [
  ["upgrade", "--apply"],
  ["template", "table", "out.tsx"],
  ["component", "missing"],
  ["docs", "__proto__"],
]) {
  const child = spawnSync(process.execPath, [bin, "--json", ...cmd], {
    encoding: "utf8",
    cwd: __dirname,
    timeout: 30000,
  });
  assert.equal(child.status, 1);
  assert.equal(JSON.parse(child.stdout).type, "error");
}
if (install) {
  const link = path.join(install, "node_modules/.bin", name);
  if (fs.existsSync(link))
    assert.equal(
      execFileSync(link, ["--version"], {
        encoding: "utf8",
        cwd: install,
      }).trim(),
      api.version,
    );
}
console.log(
  name,
  process.versions.bun || process.version,
  paired.length,
  "reference calls, all 1139 records, guard suggestions, read-only failures and CLI flags pass",
);
