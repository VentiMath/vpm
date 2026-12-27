"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const own = candidate("vionic-utils-array"),
  control = require(path.join(tools, "@ionic/utils-array"));
const upstream = path.join(tools, "@ionic/utils-subprocess/dist/index.js");
const cap = (name, deps) =>
  rebind(path.join(tools, "@capacitor/cli/dist", name + ".js"), deps);

async function contracts() {
  let count = 0;
  for (let size = 0; size < 33; size++) {
    const samples = Object.freeze(
      Array.from({ length: size }, (_, n) => (n * 17 + size) % 13),
    );
    for (let n = 1; n <= 8; n++) {
      const pred = async (v) => (v + n) % 3 === 0;
      for (const method of ["filter", "concurrentFilter", "map"]) {
        assert.deepEqual(
          await own[method](samples, pred),
          await control[method](samples, pred),
        );
        count++;
      }
      const sum = async (acc, v, i) => acc + v * i;
      assert.equal(
        await own.reduce(samples, sum, n),
        await control.reduce(samples, sum, n),
      );
      count++;
      const args = [n - 2 === size ? size + 1 : n - 2, size - n];
      for (const method of ["move", "replace", "splice"]) {
        assert.deepEqual(
          own[method](samples, ...args),
          control[method](samples, ...args),
        );
        count++;
      }
    }
  }
  for (let size = 0; size < 33; size++) {
    const data = Array.from({ length: size }, (_, i) => i);
    assert.deepEqual(control.replace(data, size, 42), [...data, 42]);
    assert.deepEqual(own.replace(data, size, 42), data);
  }
  const input = [, "a", , undefined];
  await assert.rejects(
    control.concurrentFilter(input, async () => true),
    TypeError,
  );
  assert.deepEqual(await own.concurrentFilter(input, async () => true), [
    "a",
    undefined,
  ]);
  return count;
}

async function checkTools(api, root) {
  const sub = rebind(upstream, { "@ionic/utils-array": api });
  const dirs = ["absent", "plain", "one", "two"].map((d) => path.join(root, d));
  const PATH = dirs.join(path.delimiter);
  const expected = dirs.slice(-2).map((d) => path.join(d, "pod"));
  const all = await sub.findExecutables("pod", { PATH });
  assert.deepEqual(all, expected);
  assert.equal(await sub.which("pod", { PATH }), expected[0]);
  assert.deepEqual(await sub.findExecutables("none", { PATH }), []);
  await assert.rejects(sub.which("none", { PATH }), { code: "ENOENT" });
  const cli = cap("util/subprocess", {
    "@ionic/utils-subprocess": {
      ...sub,
      which: (program) => sub.which(program, { PATH }),
    },
  });
  const ios = cap("ios/common", { "../util/subprocess": cli });
  const check = async (podPath) =>
    ios.checkCocoaPods({ ios: { podPath }, cli: { os: "mac" } });
  assert.equal(await cli.isInstalled("xcodebuild"), true);
  assert.equal(await check("pod"), null);
  assert.match(await check("not-installed"), /CocoaPods is not installed/);
}
async function windows(api) {
  // Supply the Windows suffix list on every host. Delay the first match
  // to check both extension precedence and directory precedence.
  const trace = [];
  const sub = rebind(upstream, {
    "@ionic/utils-array": api,
    "@ionic/utils-terminal": { TERMINAL_INFO: { windows: true } },
    "@ionic/utils-process": { getPathParts: (text) => text.split(";") },
    "@ionic/utils-fs": {
      isExecutableFile: async (p) => {
        trace.push(p);
        if (path.dirname(p) === "first")
          await new Promise((done) => setImmediate(done));
        return !p.endsWith(".com");
      },
    },
  });
  const old = process.env.PATHEXT;
  let found;
  try {
    // Ionic 3.0.1 takes extensions from the environment on this path.
    process.env.PATHEXT = ".COM;.EXE;.CMD";
    found = await sub.findExecutables("adb", { PATH: "first;second" });
  } finally {
    if (old === undefined) delete process.env.PATHEXT;
    else process.env.PATHEXT = old;
  }
  assert.deepEqual(
    found,
    [".exe", ".cmd"].flatMap((s) =>
      ["first", "second"].map((d) => path.join(d, "adb" + s)),
    ),
  );
  return [found, trace];
}
async function main() {
  const count = await contracts();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-path-"));
  try {
    for (const name of ["one", "two", "plain"]) {
      const dir = path.join(root, name);
      fs.mkdirSync(dir);
      for (const tool of ["pod", "xcodebuild"])
        fs.writeFileSync(path.join(dir, tool), "", {
          mode: name === "plain" ? 0o644 : 0o755,
        });
    }
    for (const api of [own, control]) await checkTools(api, root);
    assert.deepEqual(await windows(own), await windows(control));
    console.log(
      count,
      "dense array comparisons, sparse input and end-index fixes, PATH order, simulated PATHEXT order and Capacitor tool checks passed",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
