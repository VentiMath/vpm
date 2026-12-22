"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("path-exists"),
  v = require(directory("vpath-exists"));
const fs = require("node:fs"),
  path = require("node:path");
async function run() {
  const tmp = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "vpm-exists-"),
  );
  try {
    const file = path.join(tmp, "package.json"),
      link = path.join(tmp, "link");
    fs.writeFileSync(file, "{}");
    fs.symlinkSync(file, link);
    for (const state of ["present", "missing", "restored"]) {
      if (state === "missing") fs.unlinkSync(file);
      if (state === "restored") fs.writeFileSync(file, "{}");
      const paths = [file, link, tmp, path.join(file, "no")];
      for (const p of paths)
        for (const old of [ref, get("path-exists-legacy")]) {
          a.equal(v.sync(p), old.sync(p));
          a.equal(await v(p), await old(p));
        }
      const first = paths.find(v.sync);
      a.equal(first, state === "missing" ? tmp : file);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
