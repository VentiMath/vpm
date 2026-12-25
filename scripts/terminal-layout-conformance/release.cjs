"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");

function verifyInstall(dir, manifest) {
  const root = createRequire(path.join(dir, "package.json"));
  for (const entry of manifest.packages) {
    const file = root.resolve(entry.name + "/package.json");
    const local = createRequire(file);
    const hash = (f) =>
      createHash("sha256").update(fs.readFileSync(f)).digest("hex");
    assert.equal(hash(file), entry.packageJsonSHA256, entry.name);
    const meta = JSON.parse(fs.readFileSync(file));
    assert.deepEqual(meta.dependencies ?? {}, entry.dependencies);
    for (const [name, url] of Object.entries(entry.dependencies)) {
      assert.equal(
        local.resolve(name),
        root.resolve(name),
        name + " duplicated",
      );
      assert.equal(manifest.packages.find((p) => p.name === name).url, url);
    }
    for (const [source, digest] of Object.entries(entry.sourceFiles))
      assert.equal(hash(path.join(path.dirname(file), source)), digest, source);
  }
}
function check(dir, manager, staged, run) {
  const installed = require("../testing-library-conformance/installed.cjs");
  for (const entry of ["slice", "wrap"]) {
    installed(
      "v" + entry + "-ansi",
      dir,
      path.join(__dirname, entry + ".cjs"),
      manager,
      staged,
    );
  }
  const usage = fs.readFileSync(path.join(__dirname, "consumer.mts"), "utf8");
  for (const ext of ["mts", "cts"]) {
    const snippet =
      ext === "mts"
        ? usage
        : usage.replace(
            /import (\w+) from ("[^"]+");/g,
            "import $1 = require($2);",
          );
    fs.writeFileSync(path.join(dir, "terminal." + ext), snippet);
    // Node's strip-only mode cannot execute TypeScript import assignments.
    if (ext === "cts")
      fs.writeFileSync(
        path.join(dir, "terminal.cjs"),
        snippet.replace(/^import /gm, "const "),
      );
  }
  const { compile, clean } = require("../platform-types.cjs");
  for (const mode of ["NodeNext", "Bundler"]) {
    clean(
      compile({
        compilerOptions: {
          noEmit: true,
          strict: true,
          skipLibCheck: false,
          lib: ["ES2022"],
          types: [],
          target: "ES2022",
          module: mode === "NodeNext" ? mode : "ESNext",
          moduleResolution: mode,
        },
        files: [
          dir + "/terminal.mts",
          ...(mode === "NodeNext" ? [dir + "/terminal.cts"] : []),
        ],
      }),
    );
  }
  for (const runtime of ["node", "bun"])
    for (const ext of ["mts", "cjs"]) run(runtime, ["terminal." + ext], dir);
}
module.exports = { verifyInstall, check };
