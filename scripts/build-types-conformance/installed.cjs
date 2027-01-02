"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { root, compiler } = require("../platform-types.cjs");

// Use an actual installation as the config directory. The test must resolve
// the consumer's types entry without workspace paths or ambient Bun packages.
module.exports = function checkInstalled(dir, manager, run, family) {
  assert.equal(family, "vbun-types");
  const pkg = path.join(dir, "node_modules", family);
  const meta = JSON.parse(fs.readFileSync(path.join(pkg, "package.json")));
  assert.equal(meta.name, family);
  assert.equal(meta.version, "1.5.0");
  assert.deepEqual(meta.dependencies ?? {}, {});
  const source = path.join(root, "packages", family, "test", "consumer.mts");
  fs.copyFileSync(source, path.join(dir, "consumer.mts"));
  const tsc = compiler().path;
  for (const web of [true, false]) {
    const compilerOptions = {
      noEmit: true,
      strict: true,
      skipLibCheck: false,
      target: web ? "ESNext" : "ES2022",
      lib: web ? ["ES2020", "DOM", "DOM.Iterable", "ScriptHost"] : ["ES2022"],
      module: web ? "ESNext" : "NodeNext",
      moduleResolution: web ? "Bundler" : "NodeNext",
      types: [family],
    };
    fs.writeFileSync(
      path.join(dir, "tsconfig.json"),
      JSON.stringify({ compilerOptions, files: ["consumer.mts"] }),
    );
    const files = run("node", [tsc, "-p", ".", "--listFiles"], dir)
      .split(/\r?\n/)
      .map(file => path.normalize(file));
    assert(files.includes(path.join(pkg, "index.d.ts")));
    const loaded = files.filter(file => file.startsWith(dir + path.sep));
    assert.deepEqual(loaded.sort(), [
      path.join(dir, "consumer.mts"),
      path.join(pkg, "index.d.ts"),
    ]);
  }
  console.log(manager + " installed vbun-types passed web and server consumers");
};
