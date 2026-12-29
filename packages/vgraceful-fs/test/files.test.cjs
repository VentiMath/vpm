"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const native = require("node:fs");
const { join, dirname } = require("node:path");
const { tmpdir } = require("node:os");
const before = [
  native.close,
  native.closeSync,
  native.open,
  process.cwd,
  process.chdir,
];
const fs = require("vgraceful-fs");
const pressure = require(
  join(dirname(require.resolve("vgraceful-fs/package.json")), "pressure.cjs"),
);
const err = (code) => Object.assign(new Error(code), { code });
const call = (fn, ...args) =>
  new Promise((resolve, reject) =>
    fn(...args, (error, value) => (error ? reject(error) : resolve(value))),
  );

test("package and module exports agree without replacing native hooks", async () => {
  const api = await import("vgraceful-fs");
  assert.equal(api.default, fs);
  assert.equal(api.readFile, fs.readFile);
  assert.deepEqual(
    [native.close, native.closeSync, native.open, process.cwd, process.chdir],
    before,
  );
  assert.notEqual(fs, native);
  assert.equal(fs.promises, native.promises);
  assert.equal(fs.constants.O_RDONLY, native.constants.O_RDONLY);
});
test("walk, read, append, copy and descriptor round trip", async (t) => {
  const dir = native.mkdtempSync(join(tmpdir(), "vpm-fs-"));
  t.after(() => native.rmSync(dir, { force: true, recursive: true }));
  const dest = join(dir, "b"),
    src = join(dir, "a");
  await call(fs.writeFile, src, "Grüße");
  await call(fs.appendFile, src, "!");
  await call(fs.copyFile, src, dest);
  assert.deepEqual(await call(fs.readdir, dir), ["a", "b"]);
  assert.ok(
    (await call(fs.readdir, dir, { withFileTypes: true })).every((d) =>
      d.isFile(),
    ),
  );
  assert.equal(await call(fs.readFile, dest, "utf8"), "Grüße!");
  assert.ok(Buffer.isBuffer(await call(fs.readFile, dest)));
  const fd = await call(fs.open, dest, "r");
  try {
    const buf = Buffer.alloc(8);
    assert.equal(await call(fs.read, fd, buf, 0, 8, 0), 8);
    assert.equal(buf.toString(), "Grüße!");
  } finally {
    await call(fs.close, fd);
  }
  await assert.rejects(call(fs.readFile, join(dir, "missing")), {
    code: "ENOENT",
  });
});
test("all pressure paths preserve original arguments and callback values", async () => {
  for (const method of [
    "readFile",
    "writeFile",
    "appendFile",
    "copyFile",
    "open",
    "readdir",
  ]) {
    const options = { encoding: "utf8" };
    let calls = 0;
    const fake = {
      [method](name, opt, cb) {
        assert.equal(this, fake);
        assert.equal(name, "input");
        assert.equal(opt, options);
        calls++;
        if (calls <= 2)
          return queueMicrotask(() =>
            cb(err(calls === 1 ? "EMFILE" : "ENFILE")),
          );
        cb(null, method === "readdir" ? ["z", "a"] : 42);
      },
    };
    const api = fs.gracefulify(fake),
      previous = api[method];
    assert.equal(fs.gracefulify(fake)[method], previous);
    assert.deepEqual(
      await call(api[method], "input", options),
      method === "readdir" ? ["a", "z"] : 42,
    );
    assert.equal(calls, 3);
  }
});
test("terminal errors and sync argument failures propagate directly", async () => {
  const failure = err("EACCES");
  let calls = 0;
  const fake = fs.gracefulify({
    open(file, cb) {
      calls++;
      if (!cb) throw failure;
      cb(failure);
    },
  });
  await assert.rejects(call(fake.open, "x"), (e) => e === failure);
  assert.throws(
    () => fake.open("x"),
    (e) => e === failure,
  );
  assert.equal(calls, 2);
});
test("blocked operations rotate fairly, even when the first fails again", async () => {
  const trace = [];
  const fake = fs.gracefulify({
    readFile(file, cb) {
      trace.push(file);
      if (trace.length <= 3) cb(err("EMFILE"));
      else cb(null, file);
    },
    closeSync() {
      return true;
    },
    close(fd, cb) {
      cb(null);
    },
  });
  const files = ["a", "b"].map((f) => call(fake.readFile, f));
  assert.equal(fake.closeSync(7), true);
  await call(fake.close, 4);
  assert.deepEqual(await Promise.all(files), ["a", "b"]);
  assert.deepEqual(trace, ["a", "b", "a", "b", "a"]);
});
test("a steady stream of closes cannot reset the deadline or create extra timers", () => {
  let clock = 1,
    next = 0,
    expired = 0;
  const timers = new Map();
  const queue = pressure(
    () => clock,
    (fn, ms) => {
      timers.set(++next, { fn, ms });
      return next;
    },
    (id) => timers.delete(id),
  );
  const failure = err("EMFILE");
  const task = {
    retry() {
      queue.defer(task);
    },
    error: failure,
    finish(e) {
      assert.equal(e, failure);
      expired++;
    },
  };
  queue.defer(task);
  for (let i = 0; i < 60; i++) {
    clock += 1000;
    queue.release();
    queue.release();
    assert.equal(timers.size, 1);
    const [[id, job]] = timers;
    assert.equal(job.ms, 0);
    timers.delete(id);
    job.fn();
  }
  assert.equal(timers.size, 0);
  assert.equal(expired, 1);
});
test("a nonblocking read gets at most ten EAGAIN retries and keeps its buffer", async () => {
  let n = 0,
    m = 0;
  const buf = Buffer.alloc(5);
  const fake = fs.gracefulify({
    read(fd, b, cb) {
      if (++n < 11) cb(err("EAGAIN"));
      else cb(null, 5, b);
    },
    readSync() {
      m++;
      throw err("EAGAIN");
    },
  });
  await new Promise((resolve, reject) =>
    fake.read(1, buf, (e, count, received) => {
      if (e) return reject(e);
      assert.equal(count, 5);
      assert.equal(received, buf);
      resolve();
    }),
  );
  assert.throws(() => fake.readSync(), { code: "EAGAIN" });
  assert.equal(n, 11);
  assert.equal(m, 11);
});
