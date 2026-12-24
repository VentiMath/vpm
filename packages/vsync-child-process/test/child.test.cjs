"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SyncChildProcess: Child } = require("vsync-child-process");

function collect(child) {
  const chunks = { stdout: [], stderr: [] };
  for (;;) {
    const event = child.next();
    if (event.done) {
      assert.equal(event.value.type, "exit");
      assert.equal(child.next().value, undefined);
      assert.equal(child.next().done, true);
      assert.ok(child.stdin.destroyed);
      child.kill();
      return {
        ...event.value,
        stdout: Buffer.concat(chunks.stdout),
        stderr: Buffer.concat(chunks.stderr),
      };
    }
    assert.ok(Buffer.isBuffer(event.value.data));
    chunks[event.value.type].push(event.value.data);
  }
}
test("the two module paths expose one implementation", async () => {
  assert.equal((await import("vsync-child-process")).SyncChildProcess, Child);
});
test("two-way exchange snapshots each input slice before returning", () => {
  const child = new Child(process.execPath, [
    "-e",
    "process.stdin.pipe(process.stdout)",
  ]);
  const source = Buffer.alloc(64, 255);
  for (let i = 0; i < 128; i++) {
    const bytes = source.subarray(3, 7);
    bytes.writeUInt32LE(i);
    child.stdin.write(bytes);
    source.fill(255);
    const parts = [];
    let size = 0;
    while (size < 4) {
      const event = child.next();
      assert.equal(event.value.type, "stdout");
      parts.push(event.value.data);
      size += event.value.data.length;
    }
    assert.equal(size, 4);
    assert.equal(Buffer.concat(parts).readUInt32LE(), i);
  }
  child.stdin.end("✓");
  const rest = collect(child);
  assert.equal(rest.stdout.toString(), "✓");
  assert.equal(rest.code, 0);
});
test("drains both pipes, including data after multiple pause/resume cycles", () => {
  const child = new Child(process.execPath, [
    "-e",
    "process.stdout.write(Buffer.alloc(3200000,65));process.stderr.write(Buffer.alloc(2200000,66));process.exitCode=12",
  ]);
  child.stdin.end();
  const result = collect(child);
  assert.equal(result.code, 12);
  assert.ok(result.stdout.equals(Buffer.alloc(3200000, 65)));
  assert.ok(result.stderr.equals(Buffer.alloc(2200000, 66)));
});
test("cwd, environment, arguments, and final output", () => {
  const child = new Child(
    process.execPath,
    [
      "-e",
      "process.stdout.write([process.cwd(),process.env.SAMPLE,process.argv[1]].join('|'))",
      "two words",
    ],
    { cwd: process.cwd(), env: { ...process.env, SAMPLE: "worker" } },
  );
  child.stdin.end();
  assert.equal(
    collect(child).stdout.toString(),
    [process.cwd(), "worker", "two words"].join("|"),
  );
});
test("bad launch retains its system error code, then closes with status one", () => {
  const child = new Child("vpm-command-that-does-not-exist-423985", {
    windowsHide: true,
  });
  assert.throws(() => child.next(), { code: "ENOENT" });
  assert.equal(collect(child).code, 1);
});
test("can terminate an active interactive process", () => {
  const child = new Child(process.execPath, [
    "-e",
    "setInterval(()=>{},5000);process.stdout.write('!')",
  ]);
  assert.equal(child.next().value.data.toString(), "!");
  child.kill();
  const result = collect(child);
  assert.ok(
    result.signal === "SIGTERM" ||
      result.code === 143 ||
      (process.platform === "win32" && result.code !== 0),
  );
});
