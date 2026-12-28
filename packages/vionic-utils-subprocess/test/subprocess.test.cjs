"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const api = require("vionic-utils-subprocess");
const { Subprocess, SubprocessError, which, findExecutables } = api;
test("module entries share the same error class", async () => {
  const m = await import("vionic-utils-subprocess");
  assert.equal(m.default, api);
  assert.equal(m.SubprocessError, SubprocessError);
});
test("expands only a leading standalone tilde in each directory", () => {
  const home = os.homedir();
  const dirs = ["~", "~user", "~/sdk", "", "bin/~", "~\\tools"];
  assert.equal(
    api.convertPATH(dirs.join(path.delimiter)),
    [home, "~user", home + "/sdk", "", "bin/~", home + "\\tools"].join(
      path.delimiter,
    ),
  );
});
test("lookup keeps PATH order, explicit paths and missing command semantics", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm lookup "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dirs = ["b", "missing", "a"].map((d) => path.join(dir, d));
  const expected = [dirs[0], dirs[2]].map((d) => path.join(d, "pod.exe"));
  for (const p of expected) {
    fs.mkdirSync(path.dirname(p));
    fs.writeFileSync(p, "", { mode: 0o755 });
  }
  const options = { PATH: dirs.join(path.delimiter), PATHEXT: ".EXE" };
  assert.deepEqual(await findExecutables("pod.exe", options), expected);
  assert.equal(await which("pod.exe", options), expected[0]);
  assert.equal(await which(expected[0], { PATH: "" }), expected[0]);
  assert.deepEqual(await findExecutables("unknown", options), []);
  await assert.rejects(which("unknown", options), { code: "ENOENT" });
  if (process.platform === "win32") {
    assert.deepEqual(await findExecutables("pod", options), expected);
    assert.deepEqual(
      await findExecutables("pod", { ...options, PATHEXT: ".CMD" }),
      [],
    );
    const env = new Subprocess("pod", [], { env: { Path: "first" } }).options
      .env;
    assert.equal(env.PATH, "first");
  }
});
test("real process gets literal argv, caller PATH and separate channels without mutating options", async () => {
  const input = "x; echo $PATH";
  const options = Object.freeze({
    env: Object.freeze({ PATH: "sdk" }),
    stdio: "ignore",
  });
  const args = Object.freeze([
    "-e",
    'process.stdout.write(JSON.stringify([process.argv[1],process.env.PATH]));process.stderr.write("warning")',
    input,
  ]);
  const cmd = new Subprocess(process.execPath, args, options);
  assert.equal(cmd.name, path.basename(process.execPath));
  assert.deepEqual(JSON.parse(await cmd.output()), [input, "sdk"]);
  assert.equal(cmd.options.stdio, "ignore");
  assert.deepEqual(cmd.args, args);
});
test("run exposes the live handle and propagates failures", async () => {
  const done = new Subprocess(process.execPath, [
    "-e",
    "process.exit(9)",
  ]).run();
  assert.ok(done.p.pid > 0);
  await assert.rejects(done, {
    name: "SubprocessError",
    code: api.ERROR_NON_ZERO_EXIT,
    exitCode: 9,
  });
});
test("child error reports command not found with original cause", async () => {
  await assert.rejects(
    new Subprocess(
      path.join(os.tmpdir(), "vpm-no-such-file-3f0303"),
      [],
    ).output(),
    (e) => {
      assert.ok(e instanceof SubprocessError);
      assert.equal(e.code, api.ERROR_COMMAND_NOT_FOUND);
      assert.equal(e.cause.code, "ENOENT");
      assert.equal(e.output, "");
      return true;
    },
  );
});
function fixture(close) {
  const child = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  });
  class Recorded extends Subprocess {
    spawn() {
      setImmediate(() => {
        const data = Buffer.from("x🌎");
        child.stdout.write(data.subarray(0, 3));
        child.stderr.write("!");
        child.stdout.end(data.subarray(3));
        child.stderr.end("?");
        setImmediate(() => close(child));
      });
      return child;
    }
  }
  return [new Recorded("fixture"), child];
}
test("decode interleaved UTF-8 per channel, detach listeners after close", async () => {
  for (const method of ["output", "combinedOutput"]) {
    const [cmd, child] = fixture((c) => c.emit("close", 0, null));
    assert.equal(await cmd[method](), method === "output" ? "x🌎" : "x!🌎?");
    for (const ev of ["error", "close"])
      assert.equal(child.listenerCount(ev), 0);
    for (const pipe of [child.stdout, child.stderr])
      assert.equal(pipe.listenerCount("data"), 0);
  }
});
test("preserve combined diagnostics on signal and exit", async () => {
  for (const [code, signal] of [
    [4, null],
    [null, "SIGTERM"],
  ]) {
    const [cmd] = fixture((c) => c.emit("close", code, signal));
    await assert.rejects(cmd.output(), {
      code: signal ? api.ERROR_SIGNAL_EXIT : api.ERROR_NON_ZERO_EXIT,
      output: "x!🌎?",
      ...(signal ? { signal } : { exitCode: code }),
    });
  }
});
test("error before close settles once and carries the error", async () => {
  const cause = Object.assign(new Error("blocked"), { code: "EACCES" });
  const [cmd] = fixture((c) => {
    c.emit("error", cause);
    c.emit("close", 1, null);
  });
  await assert.rejects(cmd.output(), {
    message: "Command error.",
    cause,
    output: "x!🌎?",
  });
});
