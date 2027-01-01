"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { createHash } = require("node:crypto");
const config = require("./release.cjs");

function graph(dir, manifest) {
  const root = createRequire(path.join(dir, "package.json"));
  const items = new Map(manifest.packages.map((m) => [m.name, m]));
  const seen = new Set();
  const checked = new Set();
  const digest = (file) =>
    createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  function visit(from, request, name) {
    const entry = from.resolve(request);
    let home = path.dirname(entry);
    while (!fs.existsSync(path.join(home, "package.json"))) {
      assert.notEqual(home, path.dirname(home), entry);
      home = path.dirname(home);
    }
    const file = path.join(home, "package.json");
    const pkg = JSON.parse(fs.readFileSync(file));
    assert.equal(pkg.name, name, entry);
    if (seen.has(file)) return;
    seen.add(file);
    const item = items.get(name);
    if (!item) {
      assert.equal(name, "vsource-map-js");
      assert.equal(pkg.version, "1.2.4");
      return;
    }
    assert.equal(digest(file), item.packageJsonSHA256, file);
    for (const [src, hash] of Object.entries(item.sourceFiles)) {
      assert.equal(digest(path.join(home, src)), hash, name + "/" + src);
    }
    for (const child of Object.keys(item.dependencies))
      visit(createRequire(file), child, child);
    checked.add(name);
  }
  for (const [name, host] of Object.entries({
    postcss: "vite",
    picomatch: "vite",
    tinyglobby: "vite",
    "@rolldown/pluginutils": "rolldown",
    "detect-libc": "lightningcss",
  }))
    visit(createRequire(root.resolve(host)), name, config.overrides[name]);
  for (const p of items.values()) assert.ok(checked.has(p.name), p.name);
}

module.exports = function check({
  dir,
  manager,
  manifest,
  consumer,
  local,
  published,
  run,
  installOnly,
}) {
  // Bun fetches internal URL dependencies before applying local overrides.
  // For staging only, unpack the unpublished branch into the locked hosts.
  // After publication both managers must resolve the actual five URLs.
  const stagedBun = manager === "bun" && !published;
  const overrides = published
    ? consumer.overrides
    : {
        ...Object.fromEntries(
          Object.entries(config.overrides).map(([key, name]) => [
            key,
            local[name],
          ]),
        ),
        ...local,
      };
  if (stagedBun) {
    delete overrides.picomatch;
    delete overrides.tinyglobby;
    for (const name of config.names) delete overrides[name];
  }
  function verify() {
    if (stagedBun) {
      for (const name of [
        "vpicomatch",
        "vtinyglobby",
        "vfdir",
        "vminimatch",
        "vbrace-expansion",
        "vbalanced-match",
      ]) {
        const dep =
          name === "vpicomatch" || name === "vtinyglobby"
            ? name.slice(1)
            : name;
        const target = path.join(dir, "node_modules", dep);
        fs.rmSync(target, { recursive: true, force: true });
        fs.mkdirSync(target, { recursive: true });
        run(
          "tar",
          ["-xzf", local[name].slice(5), "--strip-components=1", "-C", target],
          dir,
        );
        if (name === "vpicomatch")
          fs.symlinkSync(dep, path.join(dir, "node_modules", name), "dir");
      }
    }
    graph(dir, manifest);
  }
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: config.host,
      overrides,
    }),
  );
  const npm = manager === "npm";
  const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
  const common = npm
    ? ["--ignore-scripts", "--no-audit", "--no-fund"]
    : ["--ignore-scripts"];
  run(manager, ["install", ...common], dir);
  const original = fs.readFileSync(lock);
  for (const url of Object.values(config.externalPins))
    assert.ok(original.includes(url), url);
  if (published)
    for (const item of manifest.packages)
      assert.ok(original.includes(item.url), item.name);
  verify();
  fs.rmSync(path.join(dir, "node_modules"), { recursive: true, force: true });
  run(
    manager,
    npm ? ["ci", ...common] : ["install", "--frozen-lockfile", ...common],
    dir,
  );
  assert.deepEqual(fs.readFileSync(lock), original);
  verify();
  if (!installOnly) {
    fs.copyFileSync(
      path.join(__dirname, "consumer.mjs"),
      path.join(dir, "consumer.mjs"),
    );
    for (const bin of ["node", "bun"]) run(bin, ["consumer.mjs"], dir);
  }
  console.log(
    manager,
    stagedBun
      ? "locked hosts with staged glob archives"
      : "fresh and frozen URL overrides",
    "verified",
  );
};
module.exports.graph = graph;
