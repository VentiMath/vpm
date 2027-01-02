"use strict";

const fs = require("node:fs");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { compiler, root } = require("../platform-types.cjs");

const digest = (file) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");

// Install the web types only under Node's import key. A second, direct
// install of vundici-types could hide a broken override in the lockfile.
module.exports = function check({ dir, manager, manifest, consumer, local, published, run }) {
  dir = fs.realpathSync(dir);
  const spec = structuredClone(consumer);
  if (!published) {
    spec.devDependencies["vbun-types"] = local["vbun-types"];
    spec.overrides["undici-types"] = local["vundici-types"];
  }
  assert.equal(spec.devDependencies["@types/node"], "24.19.5");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ private: true, ...spec }));
  const lock = path.join(dir, manager === "npm" ? "package-lock.json" : "bun.lock");
  const modules = path.join(dir, "node_modules");
  let original;
  for (const frozen of [false, true]) {
    if (frozen) fs.rmSync(modules, { recursive: true, force: true });
    run(
      manager,
      manager === "npm"
        ? [frozen ? "ci" : "install", "--ignore-scripts", "--no-fund", "--no-audit"]
        : ["install", "--ignore-scripts", ...(frozen ? ["--frozen-lockfile"] : [])],
      dir,
    );
    const content = fs.readFileSync(lock, "utf8");
    if (frozen) assert.equal(content, original);
    original = content;
    assert.doesNotMatch(
      content,
      /registry\.npmjs\.org\/undici-types\/|"undici-types@7\.|"bun-types@|@types\/bun@/,
    );
    assert.deepEqual(
      fs
        .readdirSync(modules)
        .filter((n) => !n.startsWith("."))
        .sort(),
      ["@types", "undici-types", "vbun-types"],
    );
    assert.deepEqual(fs.readdirSync(path.join(modules, "@types")), ["node"]);
    for (const item of manifest.packages) {
      const folder = path.join(modules, item.name === "vundici-types" ? "undici-types" : item.name);
      const metadata = path.join(folder, "package.json");
      assert.equal(digest(metadata), item.packageJsonSHA256);
      assert.equal(JSON.parse(fs.readFileSync(metadata)).name, item.name);
      for (const [file, sum] of Object.entries(item.sourceFiles))
        assert.equal(digest(path.join(folder, file)), sum);
      if (published) assert(content.includes(item.url), item.name);
    }
    checkTypes(dir, run);
    if (manager === "bun") run("bun", ["test", "process.test.mts"], dir);
    console.log(
      manager,
      frozen ? "frozen" : "fresh",
      "Node 24 + Bun server and browser checks passed",
    );
  }
};

function checkTypes(dir, run) {
  const copy = (from, to) => fs.copyFileSync(path.join(root, "packages", from), path.join(dir, to));
  copy("vbun-types/test/consumer.mts", "bun.mts");
  copy("vbun-types/test/process.test.mts", "process.test.mts");
  copy("vundici-types/node24/test/consumer.mts", "web.mts");
  copy("vundici-types/node24/test/strict.mts", "strict.mts");
  for (const web of [false, true]) {
    const compilerOptions = {
      noEmit: true,
      strict: true,
      skipLibCheck: false,
      types: ["vbun-types", "node"],
      target: "ES2024",
      lib: web ? ["ES2024", "DOM", "DOM.Iterable"] : ["ES2024"],
      module: web ? "ESNext" : "NodeNext",
      moduleResolution: web ? "Bundler" : "NodeNext",
    };
    const files = ["bun.mts", "process.test.mts", "web.mts", ...(web ? [] : ["strict.mts"])];
    fs.writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions, files }));
    const loaded = run(
      "node",
      [compiler().path, "-p", ".", "--listFiles", "--pretty", "false"],
      dir,
    ).split(/\r?\n/);
    for (const key of ["undici-types", "vbun-types"]) {
      assert.deepEqual(
        loaded.filter((file) => file.includes("/" + key + "/")),
        [path.join(dir, "node_modules", key, "index.d.ts")],
      );
    }
    assert(loaded.includes(path.join(dir, "node_modules/@types/node/index.d.ts")));
    assert.equal(
      loaded.some((file) => file.endsWith("/lib.dom.d.ts")),
      web,
    );
  }
}
