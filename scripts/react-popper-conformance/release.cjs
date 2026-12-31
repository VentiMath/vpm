"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const material =
  "https://github.com/VentiMath/vpm/releases/download/vmui-material-9.5.0-r4/";
const floating = {
  "vfloating-ui-dom": material + "vfloating-ui-dom-1.8.0.tgz",
  "vfloating-ui-core": material + "vfloating-ui-core-1.8.0.tgz",
  "vfloating-ui-utils": material + "vfloating-ui-utils-0.2.12.tgz",
};
const config = {
  names: ["vreact-popper", "vreact-fast-compare"],
  direct: ["vreact-popper"],
  fixture: "react-popper",
  externalPins: { "vfloating-ui-dom": floating["vfloating-ui-dom"] },
};

function check({ dir, manager, run, manifest, stagedBun }) {
  const root = createRequire(dir + "/package.json");
  const compare = manifest.packages.find(
    (p) => p.name === "vreact-fast-compare",
  );
  const graph = {
    "vreact-popper": {
      ...config.externalPins,
      "vreact-fast-compare": compare.url,
    },
    "vfloating-ui-dom": {
      "vfloating-ui-core": floating["vfloating-ui-core"],
      "vfloating-ui-utils": floating["vfloating-ui-utils"],
    },
    "vfloating-ui-core": {
      "vfloating-ui-utils": floating["vfloating-ui-utils"],
    },
    "vfloating-ui-utils": {},
    "vreact-fast-compare": {},
  };
  for (const [name, deps] of Object.entries(graph)) {
    const meta = root(name + "/package.json");
    assert.equal(meta.name, name);
    assert.deepEqual(meta.dependencies ?? {}, deps);
    const local = createRequire(root.resolve(name));
    for (const dep of Object.keys(deps))
      assert.equal(local.resolve(dep), root.resolve(dep));
    if (floating[name])
      assert.ok(
        floating[name].endsWith("/" + name + "-" + meta.version + ".tgz"),
      );
  }
  for (const name of [
    "react-popper",
    "@popperjs/core",
    "react-fast-compare",
    "warning",
  ])
    assert.throws(() => root.resolve(name), { code: "MODULE_NOT_FOUND" });
  for (const file of ["consumer.mts", "consumer.cts", "installed.mjs"])
    fs.copyFileSync(__dirname + "/" + file, dir + "/" + file);
  for (const runtime of ["node", "bun"])
    process.stdout.write(run(runtime, ["installed.mjs"], dir));
  process.stdout.write(run("node", [__dirname + "/types.cjs", dir], dir));
  const mode = manager === "npm" ? "production" : "development";
  process.stdout.write(
    run("node", [__dirname + "/browser.cjs"], dir, {
      VPM_POPPER_INSTALL: dir,
      VPM_REACT_MODE: mode,
    }),
  );
  console.log(
    manager,
    stagedBun ? "staged" : "installed",
    mode,
    "pinned Floating and Popper checks passed",
  );
}
module.exports = { config, check };
