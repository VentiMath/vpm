"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const { join, dirname } = require("node:path");
const { tmpdir } = require("node:os");
const write = require("vwrite-file-atomic");

function directory(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), "vpm-write-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test("module identity and callback results", async (t) => {
  const api = await import("vwrite-file-atomic");
  assert.equal(api.default, write);
  assert.equal(api.sync, write.sync);
  const file = join(directory(t), "output.ts");
  let calls = 0;
  const value = await write(file, "export default 1", (error) => {
    calls++;
    assert.ifError(error);
    return 7;
  });
  assert.equal(value, 7);
  assert.equal(calls, 1);
  assert.equal(fs.readFileSync(file, "utf8"), "export default 1");
  const fail = await write(join(file, "child"), "bad", (error) => {
    calls++;
    return error.code;
  });
  assert.ok(["ENOTDIR", "ENOENT", "EINVAL"].includes(fail));
  assert.equal(calls, 2);
});
test("old contents remain visible until the staged write replaces them", async (t) => {
  const dir = directory(t),
    file = join(dir, "target.js");
  fs.writeFileSync(file, "old");
  const value = "π and 🧮\n".repeat(130000);
  let staged;
  await write(file, value, {
    tmpfileCreated(name) {
      staged = name;
      assert.equal(dirname(name), dir);
      assert.notEqual(name, file);
      assert.equal(fs.statSync(name).size, 0);
      assert.equal(fs.readFileSync(file, "utf8"), "old");
    },
  });
  assert.ok(staged);
  assert.equal(fs.readFileSync(file, "utf8"), value);
  assert.deepEqual(fs.readdirSync(dir), ["target.js"]);
});
test("views, caller mutations, encodings and empty writes are preserved", async (t) => {
  const file = join(directory(t), "out");
  const bytes = Uint8Array.from([255, 1, 2, 3, 254]);
  const job = write(file, bytes.subarray(1, 4));
  bytes.fill(0);
  await job;
  assert.deepEqual([...fs.readFileSync(file)], [1, 2, 3]);
  write.sync(file, new DataView(new Uint8Array([4, 5, 6]).buffer, 1, 1));
  assert.deepEqual([...fs.readFileSync(file)], [5]);
  await write(file, "ff00", "hex");
  assert.deepEqual([...fs.readFileSync(file)], [255, 0]);
  write.sync(file, "");
  assert.equal(fs.statSync(file).size, 0);
});
test("one failed write cannot poison the queue or hide another failure", async (t) => {
  const dir = directory(t),
    file = join(dir, "result");
  const jobs = [],
    visits = [];
  for (let i = 0; i < 32; i++) {
    jobs.push(
      write(i % 2 ? file : dir + "/./result", String(i), {
        fsync: false,
        tmpfileCreated() {
          visits.push(i);
          if (i % 7 === 0) throw Error("stopped");
        },
      }),
    );
  }
  const states = await Promise.allSettled(jobs);
  assert.deepEqual(
    visits,
    Array.from({ length: 32 }, (_, i) => i),
  );
  assert.equal(states.filter((s) => s.status === "rejected").length, 5);
  assert.equal(fs.readFileSync(file, "utf8"), "31");
  assert.deepEqual(fs.readdirSync(dir), ["result"]);
});
test("thrown hooks clean up both synchronous and asynchronous staging files", async (t) => {
  const dir = directory(t),
    file = join(dir, "source");
  fs.writeFileSync(file, "original");
  const failure = Error("stop");
  const opts = {
    tmpfileCreated() {
      throw failure;
    },
  };
  assert.throws(
    () => write.sync(file, "bad", opts),
    (e) => e === failure,
  );
  await assert.rejects(write(file, "bad", opts), (e) => e === failure);
  assert.equal(fs.readFileSync(file, "utf8"), "original");
  assert.deepEqual(fs.readdirSync(dir), ["source"]);
});
test("reject invalid inputs and directories without modifying them", async (t) => {
  const dir = directory(t),
    file = join(dir, "missing");
  await assert.rejects(write(file, "data", { chown: { uid: 1 } }), TypeError);
  await assert.rejects(write(file, {}), TypeError);
  assert.throws(() => write.sync(file, "data", { mode: -1 }), TypeError);
  await assert.rejects(write(dir, "data"), { code: "EISDIR" });
  await assert.rejects(write(join(file, "child"), "data"), { code: "ENOENT" });
  assert.deepEqual(fs.readdirSync(dir), []);
});
test(
  "preserves ownership, file mode and explicit zero mode",
  { skip: process.platform === "win32" },
  async (t) => {
    const file = join(directory(t), "source");
    fs.writeFileSync(file, "data");
    fs.chmodSync(file, 0o751);
    const initial = fs.statSync(file);
    await write(file, "new");
    const after = fs.statSync(file);
    assert.equal(after.mode & 0o777, 0o751);
    assert.equal(after.uid, initial.uid);
    assert.equal(after.gid, initial.gid);
    write.sync(file, "private", { mode: 0o600, chown: false });
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    await write(file, "locked", { mode: 0 });
    assert.equal(fs.statSync(file).mode & 0o777, 0);
  },
);
test(
  "writes through existing symlinks and refuses dangling targets",
  { skip: process.platform === "win32" },
  async (t) => {
    const dir = directory(t),
      file = join(dir, "target"),
      link = join(dir, "link");
    fs.writeFileSync(file, "old");
    fs.symlinkSync("target", link);
    await write(link, "async");
    assert.equal(fs.readFileSync(file, "utf8"), "async");
    write.sync(link, "sync");
    assert.equal(fs.readFileSync(file, "utf8"), "sync");
    assert.ok(fs.lstatSync(link).isSymbolicLink());
    fs.unlinkSync(file);
    await assert.rejects(write(link, "broken"), { code: "ENOENT" });
    assert.ok(fs.lstatSync(link).isSymbolicLink());
  },
);
test(
  "the staging name fits even at the basename limit",
  { skip: process.platform === "win32" },
  async (t) => {
    const dir = directory(t),
      file = join(dir, "x".repeat(255));
    fs.writeFileSync(file, "old");
    await write(file, "new");
    assert.equal(fs.readFileSync(file, "utf8"), "new");
  },
);
test("a creation callback cannot substitute another file or have it removed on failure", async (t) => {
  for (const sync of [false, true])
    for (const throws of [false, true]) {
      const dir = directory(t),
        target = join(dir, "target"),
        held = join(dir, "held");
      fs.writeFileSync(target, "original");
      let replacement;
      const opts = {
        tmpfileCreated(name) {
          fs.renameSync(name, held);
          replacement = name;
          fs.writeFileSync(name, "other");
          if (throws) throw Error("cancelled");
        },
      };
      const expected = throws ? /cancelled/ : { code: "ESTALE" };
      if (sync)
        assert.throws(() => write.sync(target, "submitted", opts), expected);
      else await assert.rejects(write(target, "submitted", opts), expected);
      assert.equal(fs.readFileSync(target, "utf8"), "original");
      assert.equal(fs.readFileSync(replacement, "utf8"), "other");
      assert.equal(fs.statSync(held).size, 0);
    }
});
