"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const workspace = require("./roots.cjs");
const control = require("find-cache-dir");
const find = candidate("vfind-cache-dir");
const name = "@babel/register";
function directoryChecks() {
  const { root, app, nested, dispose } = workspace();
  try {
    let checks = 0;
    for (const cwd of [root, app, nested, path.join(nested, "uncreated")]) {
      for (const files of [
        undefined,
        ["input.js"],
        [path.join(app, "a"), path.join(nested, "b")],
        [path.join(root, "outside"), path.join(app, "inside")],
      ]) {
        for (const name of ["worker", "@babel/register", "shared/build"]) {
          const options = { cwd, files, name };
          const dir = control(options);
          assert.equal(find(options), dir);
          const a = control({ ...options, thunk: true }),
            b = find({ ...options, thunk: true });
          for (const args of [[], ["abc.json"], ["sub", "abc.json"]])
            assert.equal(b(...args), a(...args));
          checks++;
        }
      }
    }
    assert.equal(fs.existsSync(path.join(app, "node_modules")), false);
    for (const lib of [control, find]) {
      const dir = lib({ cwd: nested, name, create: true });
      assert.ok(fs.statSync(dir).isDirectory());
      assert.equal(lib({ cwd: nested, name, create: true }), dir);
    }
    const file = path.join(nested, "entry.ts");
    assert.throws(() => control({ name, cwd: root, files: file }), TypeError);
    assert.equal(
      find({ name, cwd: root, files: file }),
      control({ name, cwd: root, files: [file] }),
    );
    assert.equal(
      control({ name: "../other", cwd: app }),
      path.join(app, "node_modules", "other"),
    );
    assert.throws(() => find({ name: "../other", cwd: app }), TypeError);
    console.log(
      checks,
      "directory comparisons with three thunk calls each, directory creation and two path regressions passed",
    );
  } finally {
    dispose();
  }
}

function scenario(mode) {
  const tree = workspace();
  try {
    const base = fs.realpathSync(tree.root),
      home = path.join(base, "empty");
    fs.mkdirSync(home);
    if (mode === "home") fs.unlinkSync(path.join(base, "package.json"));
    const cwd = mode === "home" ? home : fs.realpathSync(tree.nested);
    fs.writeFileSync(path.join(cwd, "fixture.js"), 'module.exports="before";');
    const env = { ...process.env, BABEL_ENV: "vpm-test" };
    delete env.BABEL_CACHE_PATH;
    delete env.BABEL_DISABLE_CACHE;
    if (mode === "explicit")
      env.BABEL_CACHE_PATH = path.join(base, "custom", "override.json");
    if (mode === "disabled") env.BABEL_DISABLE_CACHE = "1";
    function exercise(side) {
      const results = ["write", "read"].map((round) =>
        JSON.parse(
          execFileSync(
            process.execPath,
            [
              path.resolve(__dirname, "cache-worker.cjs"),
              side,
              mode,
              round,
              base,
            ],
            { cwd, env, encoding: "utf8", timeout: 30000 },
          ),
        ),
      );
      const output = results[0][0];
      assert.ok(output.startsWith(base + path.sep));
      if (mode !== "disabled") fs.unlinkSync(output);
      return results;
    }
    const baseline = exercise("control");
    assert.deepEqual(exercise("candidate"), baseline);
  } finally {
    tree.dispose();
  }
}
directoryChecks();
for (const mode of ["nested", "explicit", "home", "disabled"]) scenario(mode);
console.log(
  "Babel Register cache writes and fresh-process reads matched in four modes",
);
