"use strict";
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const { batch, local } = require("./batch.cjs");
const path = require("node:path"),
  native = require("node:fs"),
  assert = require("node:assert/strict");
const vpm = candidate("vgraceful-fs");
const fixture = (dir, id, fs) =>
  rebind(require.resolve("../" + dir + "/node_modules/" + id), {
    "graceful-fs": fs,
  });
async function consumers(api) {
  const folder = native.realpathSync(
    native.mkdtempSync(path.join(require("node:os").tmpdir(), "vpm-users-")),
  );
  try {
    const file = path.join(folder, "base.json");
    const json = fixture("testing-library-conformance/leaves", "jsonfile", api);
    await json.writeFile(file, { answer: 42 });
    const data = await json.readFile(file);
    assert.equal(data.answer, 42);
    const resolve = fixture(
      "tailwind-resolve-conformance",
      "enhanced-resolve",
      api,
    );
    assert.equal(
      await new Promise((yes, no) =>
        resolve(folder, "./base", (err, file) => (err ? no(err) : yes(file))),
      ),
      file,
    );
    assert.equal(resolve.sync(folder, "./base"), file);
    const out = [];
    for (const name of ["fs-extra-nine", "fs-extra-app"]) {
      const extra = fixture(
        "fs-extra-conformance",
        name + "/lib/fs/index.js",
        api,
      );
      const copy = path.join(folder, name + ".json");
      await extra.copyFile(file, copy);
      await extra.appendFile(copy, "\n");
      assert.ok((await extra.stat(copy)).isFile());
      out.push(JSON.parse(await extra.readFile(copy, "utf8")));
      await extra.unlink(copy);
    }
    assert.deepEqual(out, [data, data]);
    return out;
  } finally {
    native.rmSync(folder, { recursive: true, force: true });
  }
}
(async () => {
  const control = local("graceful-fs"),
    async = local("neo-async");
  assert.deepEqual(await batch(vpm, async), await batch(control, async));
  console.log(
    "jscodeshift runner and worker matched on 24 TypeScript files and an excluded file",
  );
  assert.deepEqual(await consumers(vpm), await consumers(control));
  console.log(
    "enhanced-resolve 5.20.0, jsonfile 6.2.0 and both fs-extra adapters matched",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

if (!process.versions.bun && process.platform !== "win32") {
  require("node:child_process").execFileSync(
    "/bin/sh",
    [
      "-c",
      'ulimit -n 80 && exec "$1" "$2"',
      "pressure",
      process.execPath,
      path.join(__dirname, "pressure.cjs"),
    ],
    { timeout: 15000 },
  );
  console.log(
    "All 24 reads completed after descriptor exhaustion and release by native fs",
  );
}
