"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const exercise = require("./exercise.cjs");
const expected = exercise("control", "worker");
assert.deepEqual(exercise("candidate", "worker"), expected);
assert.deepEqual(exercise("chain", "worker"), expected);
console.log(
  "Three worker transforms matched with both the pinned and VPM plugin sets",
);
assert.deepEqual(
  exercise("candidate", "lifecycle"),
  exercise("control", "lifecycle"),
);
assert.deepEqual(exercise("candidate", "mutate"), [
  "@babel/register/first",
  "run",
  "@babel/register/second",
  "run",
]);
assert.deepEqual(exercise("control", "mutate"), [
  "@babel/register/mutated",
  "run",
  "@babel/register/mutated",
  "run",
]);
console.log(
  "Hook replacement, ignore, option isolation, error recovery and revert checked",
);

function cacheProbe({ cwd, env, run }) {
  const file = path.join(cwd, "data.js");
  const stamp = new Date(1577836800000);
  function write(value) {
    fs.writeFileSync(file, 'module.exports="' + value + '"');
    fs.utimesSync(file, stamp, stamp);
  }
  write("one");
  assert.deepEqual(run(), { result: "one!", visits: 1 });
  assert.ok(fs.statSync(env.BABEL_CACHE_PATH).isFile());
  assert.deepEqual(run(), { result: "one!", visits: 0 });
  write("two");
  const outcome = run();
  fs.writeFileSync(env.BABEL_CACHE_PATH, "{invalid");
  assert.deepEqual(run(), { result: "two!", visits: 1 });
  return outcome;
}
assert.deepEqual(exercise("candidate", "cached", cacheProbe), {
  result: "two!",
  visits: 1,
});
assert.deepEqual(exercise("control", "cached", cacheProbe), {
  result: "one!",
  visits: 0,
});
for (const side of ["control", "candidate"])
  for (const mode of ["off", "env"]) {
    exercise(side, mode, ({ cwd, env, run }) => {
      if (mode === "env") env.BABEL_DISABLE_CACHE = "1";
      fs.writeFileSync(path.join(cwd, "data.js"), 'module.exports="value"');
      assert.deepEqual(run(), { result: "value!", visits: 1 });
      assert.equal(fs.existsSync(env.BABEL_CACHE_PATH), false);
    });
  }
console.log(
  "Cross-process reuse, equal timestamp edits, corrupt files and both cache opt-outs checked",
);

for (const mode of ["trace", "default-cache"]) {
  function probe({ cwd, env, run }) {
    if (mode === "trace") {
      const first = run();
      assert.equal(run(), first);
      return first;
    }
    delete env.BABEL_CACHE_PATH;
    fs.writeFileSync(path.join(cwd, "package.json"), "{}");
    fs.writeFileSync(path.join(cwd, "data.js"), 'module.exports="local"');
    assert.deepEqual(run(), { result: "local!", visits: 1 });
    const cache = path.join(
      cwd,
      "node_modules",
      ".cache",
      "@babel",
      "register",
    );
    assert.equal(fs.readdirSync(cache).length, 1);
    return run();
  }
  assert.deepEqual(
    exercise("candidate", mode, probe),
    exercise("control", mode, probe),
  );
}
console.log(
  "Original locations, cached stack traces and default cache directories checked",
);
