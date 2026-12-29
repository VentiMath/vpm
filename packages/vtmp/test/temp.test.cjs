"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { tmpdir } = require("node:os");
const { join, basename, dirname } = require("node:path");
const tmp = require("vtmp");
function directory(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "vpm-temp-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
const file = (options) =>
  new Promise((yes, no) =>
    tmp.file(options, (error, name, fd, remove) =>
      error
        ? no(error)
        : yes({
            name,
            fd,
            remove: () =>
              new Promise((ok, fail) =>
                remove((err) => (err ? fail(err) : ok())),
              ),
          }),
    ),
  );

test("the two module entry points share the file functions and temp directory", async () => {
  const esm = await import("vtmp");
  assert.equal(tmp, esm.default);
  assert.equal(tmp.file, esm.file);
  assert.equal(tmp.tmpdir, tmpdir());
});
test("parallel files have private, unique names and tolerate caller close", async (t) => {
  const root = directory(t);
  const files = await Promise.all(
    Array.from({ length: 24 }, () =>
      file({ tmpdir: root, prefix: "jscodeshift", postfix: ".ts" }),
    ),
  );
  assert.equal(new Set(files.map((f) => f.name)).size, 24);
  for (const { name, fd, remove } of files) {
    assert.equal(dirname(name), root);
    assert.match(basename(name), /^jscodeshift-.+\.ts$/);
    if (process.platform !== "win32")
      assert.equal(fs.statSync(name).mode & 0o077, 0);
    fs.writeSync(fd, "export default 1");
    fs.closeSync(fd);
    assert.equal(fs.readFileSync(name, "utf8"), "export default 1");
    await Promise.all([remove(), remove()]);
    await remove();
  }
  assert.deepEqual(fs.readdirSync(root), []);
});
test("cleanup never closes a different file using an old descriptor number", async (t) => {
  const root = directory(t);
  const x = await file({ tmpdir: root });
  fs.closeSync(x.fd);
  const other = fs.openSync(join(root, "other"), "wx+");
  try {
    await x.remove();
    fs.writeSync(other, "open");
    assert.equal(fs.fstatSync(other).size, 4);
  } finally {
    fs.closeSync(other);
  }
  assert.equal(fs.existsSync(x.name), false);
});
test("a replacement at the same path survives sync and async cleanup", async (t) => {
  const root = directory(t);
  for (const sync of [true, false]) {
    const x = sync
      ? tmp.fileSync({ tmpdir: root })
      : await file({ tmpdir: root });
    fs.renameSync(x.name, x.name + ".moved");
    fs.writeFileSync(x.name, "new");
    if (sync) {
      x.removeCallback();
      x.removeCallback();
    } else await x.remove();
    assert.equal(fs.readFileSync(x.name, "utf8"), "new");
  }
});
test("a requested name cannot overwrite another file", async (t) => {
  const dir = directory(t),
    opts = { tmpdir: dir, name: "shared" };
  const held = tmp.fileSync(opts);
  try {
    fs.writeSync(held.fd, "first");
    assert.throws(() => tmp.fileSync(opts), { code: "EEXIST" });
    await assert.rejects(file(opts), { code: "EEXIST" });
    assert.equal(fs.readFileSync(held.name, "utf8"), "first");
  } finally {
    held.removeCallback();
  }
});
test("discard, detach, keep and manual removal have independent ownership", async (t) => {
  const root = directory(t);
  const detached = await file({ tmpdir: root, detachDescriptor: true });
  try {
    await detached.remove();
    assert.ok(fs.fstatSync(detached.fd).isFile());
  } finally {
    fs.closeSync(detached.fd);
  }
  const kept = tmp.fileSync({
    tmpdir: root,
    keep: true,
    discardDescriptor: true,
  });
  assert.equal(kept.fd, undefined);
  assert.ok(fs.existsSync(kept.name));
  kept.removeCallback();
  assert.deepEqual(fs.readdirSync(root), []);
});
test("invalid file components and conflicting ownership are rejected before creation", async (t) => {
  const root = directory(t);
  for (const options of [
    { prefix: "../x" },
    { postfix: "a\\b" },
    { name: ".." },
    { name: "" },
    { dir: "sub" },
    { mode: -1 },
    { tries: 0 },
    { discardDescriptor: true, detachDescriptor: true },
  ]) {
    const o = { tmpdir: root, ...options };
    assert.throws(() => tmp.fileSync(o));
    await assert.rejects(file(o));
  }
  assert.deepEqual(fs.readdirSync(root), []);
});
