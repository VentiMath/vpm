"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");
const { root } = require("../platform-types.cjs");
const { run } = require("../build-types-conformance/fixture.cjs");
const pkg = process.argv[2];
require("./fixture.cjs")(pkg, ({ tmp, base, reference, prepare }) => {
  for (const [id, dir] of [
    ["registry", reference],
    ["shared", reference],
    ["candidate", base],
  ]) {
    const compile = prepare(id, dir);
    for (const mode of ["Bundler", "NodeNext"]) {
      compile(mode);
      console.log(pkg, id, mode, "passed");
    }
  }
  const pins = {};
  function pack(name) {
    if (pins[name]) return;
    const source = path.join(root, "packages", name);
    const meta = require(path.join(source, "package.json"));
    const tar = name + "-" + meta.version + ".tgz";
    run(
      "bun",
      ["pm", "pack", "--ignore-scripts", "--destination", tmp],
      source,
    );
    pins[name] = "file:../" + tar;
    const files = run("tar", ["-tzf", tar], tmp)
      .trim()
      .split("\n")
      .map((f) => f.replace(/^package\//, ""));
    assert.deepEqual(
      files.sort(),
      [...meta.files, "LICENSE", "README.md", "package.json"].sort(),
    );
    const manifest = JSON.parse(
      run("tar", ["-xOf", tar, "package/package.json"], tmp),
    );
    for (const [dep, version] of Object.entries(manifest.dependencies || {})) {
      assert.equal(
        version,
        require(path.join(root, "packages", dep, "package.json")).version,
      );
      pack(dep);
    }
  }
  pack(pkg);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(tmp, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        private: true,
        dependencies: pins,
        ...(manager === "bun" ? { overrides: pins } : {}),
      }),
    );
    const modules = path.join(dir, "node_modules");
    for (const frozen of [false, true]) {
      if (frozen) fs.rmSync(modules, { recursive: true, force: true });
      run(
        manager,
        [
          manager === "npm" && frozen ? "ci" : "install",
          "--offline",
          "--ignore-scripts",
          ...(manager === "npm"
            ? ["--no-audit", "--no-fund"]
            : frozen
              ? ["--frozen-lockfile"]
              : []),
        ],
        dir,
      );
      const unpacked = path.join(modules, pkg);
      for (const name of Object.keys(pins)) {
        const source = path.join(root, "packages", name);
        for (const file of require(path.join(source, "package.json")).files) {
          assert.deepEqual(
            fs.readFileSync(path.join(modules, name, file)),
            fs.readFileSync(path.join(source, file)),
          );
        }
      }
      prepare(
        manager + (frozen ? "locked" : "fresh"),
        unpacked,
        true,
      )(frozen ? "NodeNext" : "Bundler");
    }
    console.log(pkg, manager, "fresh and frozen declarations passed");
  }
});
