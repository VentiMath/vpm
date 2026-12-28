"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { gzipSync } = require("node:zlib"),
  tar = require("vtar");

function record(name, body = "", type = "0", prefix = "") {
  const h = Buffer.alloc(512),
    payload = Buffer.from(body);
  const put = (v, i, n) => h.write(v.toString(8).padStart(n - 1, "0"), i);
  h.write(name);
  put(0o4755, 100, 8);
  put(payload.length, 124, 12);
  put(1710000000, 136, 12);
  h.fill(32, 148, 156);
  h.write(type, 156);
  h.write("ustar\0" + "00", 257);
  h.write(prefix, 345);
  put(
    h.reduce((a, b) => a + b, 0),
    148,
    7,
  );
  h[154] = 0;
  return Buffer.concat([
    h,
    payload,
    Buffer.alloc((512 - (payload.length % 512)) % 512),
  ]);
}
const archive = (...records) => Buffer.concat([...records, Buffer.alloc(1024)]);
function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vtar-")),
    cwd = path.join(dir, "out"),
    file = path.join(dir, "assets.tar");
  t.after(() => fs.rmSync(dir, { force: true, recursive: true }));
  fs.mkdirSync(cwd);
  return {
    dir,
    cwd,
    write(data) {
      fs.writeFileSync(file, data);
      return tar.extract({ file, cwd });
    },
  };
}
test("compressed and plain templates, implicit and explicit parents, binary, empty and executable files", async (t) => {
  const { cwd, write } = setup(t);
  const data = Buffer.alloc(1025, 255);
  const input = archive(record("./assets/"), record("gradlew", "run"));
  const valid = archive(
    record("file", data, "0", "assets/π"),
    record("./assets/", "", "5"),
    record("gradlew", "run"),
    record("empty"),
  );
  await assert.rejects(write(input), /path/);
  for (const bytes of [valid, gzipSync(valid)]) {
    await write(bytes);
    assert.deepEqual(fs.readFileSync(path.join(cwd, "assets/π/file")), data);
    assert.equal(fs.statSync(path.join(cwd, "empty")).size, 0);
    const s = fs.statSync(path.join(cwd, "gradlew"));
    if (process.platform !== "win32")
      assert.equal(s.mode & 0o4777, 0o755 & ~process.umask());
    assert.equal(Math.round(s.mtimeMs), 1710000000000);
  }
  assert.equal(tar.extract, tar.x);
});
test("invalid input fails before earlier files are written", async (t) => {
  const { cwd, write } = setup(t);
  const good = record("before", "ok");
  for (const name of [
    "../outside",
    "/absolute",
    "a/../b",
    "a//b",
    "C:/temp",
    "a\\b",
    "a:s",
    "com1.ini",
    "a./b",
    "x/".repeat(33) + "y",
  ])
    await assert.rejects(write(archive(good, record(name))), /path/);
  for (const type of ["1", "2", "3", "4", "6", "x", "L"])
    await assert.rejects(
      write(archive(good, record("link", "", type))),
      /unsupported/,
    );
  for (const extra of [
    record("before"),
    record("BEFORE"),
    record("before/b"),
    record("before/", "", "5"),
  ])
    await assert.rejects(write(archive(good, extra)), /conflicting/);
  const corrupt = archive(good);
  corrupt[0] ^= 1;
  for (const input of [
    corrupt,
    good,
    good.subarray(0, 512),
    Buffer.alloc(17),
    Buffer.concat([archive(good), good]),
    gzipSync(archive(good)).subarray(0, -4),
  ])
    await assert.rejects(write(input));
  assert.deepEqual(fs.readdirSync(cwd), []);
});
test("bounded gzip expansion and explicit destination", async (t) => {
  const { write } = setup(t);
  await assert.rejects(write(gzipSync(Buffer.alloc(32 * 1024 * 1024 + 1))));
  await assert.rejects(tar.x({ file: "no" }), TypeError);
  await assert.rejects(tar.x({ file: "no", cwd: ".", strip: 1 }), TypeError);
});
test("existing regular files are replaced without changing hard link siblings", async (t) => {
  const { dir, cwd, write } = setup(t);
  const original = path.join(dir, "original");
  fs.writeFileSync(original, "keep");
  fs.linkSync(original, path.join(cwd, "file"));
  await write(archive(record("file", "new")));
  assert.equal(fs.readFileSync(original, "utf8"), "keep");
  assert.equal(fs.readFileSync(path.join(cwd, "file"), "utf8"), "new");
});
test(
  "refuses destination links and never writes through them",
  { skip: process.platform === "win32" },
  async (t) => {
    const { dir, cwd, write } = setup(t);
    fs.symlinkSync(dir, path.join(cwd, "alias"));
    for (const name of ["alias", "alias/escaped"])
      await assert.rejects(
        write(archive(record("before"), record(name))),
        /unsafe destination/,
      );
    assert.deepEqual(fs.readdirSync(cwd), ["alias"]);
    assert.equal(fs.existsSync(path.join(dir, "escaped")), false);
  },
);
