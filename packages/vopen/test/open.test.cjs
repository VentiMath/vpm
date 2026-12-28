"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { EventEmitter } = require("node:events");
const { compileFunction } = require("node:vm");
const filename = require.resolve("vopen");
const load = compileFunction(
  fs.readFileSync(filename, "utf8"),
  ["module", "require"],
  { filename },
);

function simulated(platform, spawn, wsl = false) {
  const inputs = {
    "node:process": { platform, env: { SystemRoot: "C:\\Windows" } },
    "node:path": platform === "win32" ? path.win32 : path.posix,
    "node:child_process": { spawn },
    "vis-wsl": wsl,
  };
  const mod = { exports: {} };
  load(mod, (id) => {
    assert.ok(Object.hasOwn(inputs, id), id);
    return inputs[id];
  });
  return mod.exports;
}
function capture(platform, wsl = false) {
  const child = Object.assign(new EventEmitter(), {
    unref() {
      this.released = true;
    },
  });
  const calls = [];
  const open = simulated(
    platform,
    (...args) => {
      calls.push(args);
      return child;
    },
    wsl,
  );
  return { open, child, calls };
}

test("ESM default and CommonJS aliases use one function", async () => {
  assert.equal((await import("vopen")).default, require("vopen"));
});
test("macOS arguments preserve whitespace and shell punctuation as data", async () => {
  const target = "/Dev/John's work & samples/App.xcworkspace";
  const { open, child, calls } = capture("darwin");
  const promise = open(
    target,
    Object.freeze({
      app: Object.freeze({ name: "/Applications/Android Studio.app" }),
    }),
  );
  assert.deepEqual(calls, [
    [
      "open",
      ["-a", "/Applications/Android Studio.app", target],
      { shell: false, stdio: "ignore", detached: true },
    ],
  ]);
  assert.equal(child.released, undefined);
  child.emit("spawn");
  assert.equal(await promise, child);
  assert.equal(child.released, true);
  assert.deepEqual(child.eventNames(), []);
});
test("relative file names starting with a dash cannot turn into launcher options", async () => {
  const { open, calls, child } = capture("linux");
  const result = open("-project");
  child.emit("spawn");
  await result;
  assert.deepEqual(calls[0][1], [path.posix.resolve("-project")]);
});
test("Windows passes an explicit Android Studio path and project as distinct arguments", async () => {
  const exe = "C:\\Program Files\\Android Studio\\bin\\studio64.exe",
    project = "D:\\Projects\\math & science (test)";
  const { open, calls, child } = capture("win32");
  const p = open(project, { app: { name: exe }, wait: false });
  child.emit("spawn");
  await p;
  assert.deepEqual(calls[0].slice(0, 2), [exe, [project]]);
  assert.equal(calls[0][2].shell, false);
});
test("use OS handlers for web URLs, keep Linux files local under WSL", async () => {
  for (const [platform, wsl, command, target] of [
    [
      "win32",
      false,
      "C:\\Windows\\explorer.exe",
      "https://example.test/a?q=1&b=two",
    ],
    ["linux", true, "explorer.exe", "https://example.test/?a=b"],
    ["linux", true, "xdg-open", "/work/app"],
    ["linux", false, "xdg-open", "https://example.test"],
    ["darwin", false, "open", "/work/app.xcodeproj"],
  ]) {
    const { open, calls, child } = capture(platform, wsl);
    const result = open(target);
    child.emit("spawn");
    await result;
    assert.deepEqual(calls[0].slice(0, 2), [command, [target]]);
  }
});
test("errors reject even when detached and listeners are removed", async () => {
  for (const wait of [true, false]) {
    const { open, child } = capture("darwin");
    const promise = open("/project", { wait });
    const error = Object.assign(new Error("missing"), { code: "ENOENT" });
    child.emit("error", error);
    await assert.rejects(promise, (e) => e === error);
    assert.deepEqual(child.eventNames(), []);
    assert.equal(child.released, undefined);
  }
});
test("wait observes exit status and signal and never detaches", async () => {
  for (const [code, signal] of [
    [0, null],
    [3, null],
    [null, "SIGTERM"],
  ]) {
    const { open, child, calls } = capture("darwin");
    const result = open("/App", { wait: true });
    assert.deepEqual(calls[0][1], ["-W", "/App"]);
    child.emit("spawn");
    child.emit("close", code, signal);
    if (code === 0) assert.equal(await result, child);
    else await assert.rejects(result, { exitCode: code, signal });
    assert.equal(child.released, undefined);
    assert.deepEqual(child.eventNames(), []);
  }
});
test("reject unsupported input before spawning", async () => {
  const { open, calls } = capture("linux");
  for (const [target, options] of [
    [null],
    [""],
    ["a\0b"],
    ["/tmp", { app: { name: [] } }],
    ["foo", { app: { name: "studio", arguments: ["extra"] } }],
    ["/ok", { wait: "yes" }],
  ])
    await assert.rejects(open(target, options), TypeError);
  assert.equal(calls.length, 0);
});
test("real process accepts literal file paths and reports missing executable", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm project & space "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(fs.realpathSync(dir), "runner's fixture.cjs");
  fs.writeFileSync(
    file,
    'require("node:fs").writeFileSync(__filename+".seen",process.argv[1])',
  );
  // Force the direct-executable branch even on a Mac. Run only our fixture.
  const open = simulated("linux", require("node:child_process").spawn);
  const child = await open(file, {
    app: { name: process.execPath },
    wait: true,
  });
  assert.equal(child.exitCode, 0);
  assert.equal(fs.readFileSync(file + ".seen", "utf8"), file);
  await assert.rejects(
    open(file, { app: { name: path.join(dir, "missing-app") } }),
    { code: "ENOENT" },
  );
});

test("a delayed launch failure still reaches the caller", async () => {
  const { open, child } = capture("linux");
  const outcome = open("/tmp/project", { app: { name: "absent" } }).then(
    () => "success",
    (e) => e.code,
  );
  await new Promise((resolve) => setImmediate(resolve));
  child.emit(
    "error",
    Object.assign(new Error("launch failed"), { code: "ENOENT" }),
  );
  assert.equal(await outcome, "ENOENT");
  assert.deepEqual(child.eventNames(), []);
});
