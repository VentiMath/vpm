"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const {
  transform,
  observe,
  candidate,
  current,
  site,
} = require("./transform.cjs");
const [checkout, ref] = process.argv.slice(2);
if (!checkout || !/^[0-9a-f]{40}$/.test(ref))
  throw Error("Pass a local checkout path and full commit ID");
function git(args, input) {
  return execFileSync("git", args, {
    cwd: checkout,
    input,
    maxBuffer: 64 * 1024 * 1024,
  });
}
// Read committed blobs only. Do not run project code, configs or plugins.
const ids = git(["ls-tree", "-rz", ref, "--", "src"])
  .toString()
  .split("\0")
  .filter((line) => /\.[jt]sx$/.test(line) && line.startsWith("100"))
  .map((line) => line.split(/\s+/)[2]);
assert.ok(ids.length);
const data = git(["cat-file", "--batch"], ids.join("\n") + "\n");
let families = 0,
  signatures = 0,
  handles = 0,
  offset = 0;
for (const [i, id] of ids.entries()) {
  const nl = data.indexOf(10, offset),
    [sha, kind, length] = data.toString("utf8", offset, nl).split(" ");
  assert.equal(sha, id);
  assert.equal(kind, "blob");
  const text = data.toString("utf8", nl + 1, nl + 1 + Number(length));
  offset = nl + 2 + Number(length);
  const run = (plugin) =>
    observe(
      transform(plugin, text, { skipEnvCheck: true, emitFullSignatures: true })
        .ast,
    );
  const expected = run(site);
  for (const plugin of [current, candidate]) {
    if (JSON.stringify(run(plugin)) !== JSON.stringify(expected))
      throw new Error("Refresh callback mismatch at source ordinal " + i);
  }
  families += expected.families.length;
  signatures += expected.signatures.length;
  handles += expected.handles;
}
console.log("Matched both control versions", {
  files: ids.length,
  families,
  signatures,
  handles,
});
