"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { join, parse, resolve } = require("node:path");
const { tmpdir } = require("node:os");
const find = require("vfind-cache-dir");

function project(check) {
  const root = fs.mkdtempSync(join(tmpdir(), "vcache-test-"));
  try {
    const site = join(root, "app"),
      other = join(root, "app-extended");
    for (const dir of [root, site, other]) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(join(dir, "package.json"), "{}");
    }
    check(root, site, other);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
const name = "@babel/register";
const expected = (base) =>
  join(base, "node_modules", ".cache", "@babel", "register");

test("CommonJS and ESM share a callable and default to the working directory", async () => {
  assert.equal((await import("vfind-cache-dir")).default, find);
  assert.equal(find({ name }), expected(process.cwd()));
});

test("root changes are visible and lookup alone writes nothing", () =>
  project((root, site) => {
    const cwd = join(site, "src", "missing");
    assert.equal(find({ name, cwd }), expected(site));
    fs.unlinkSync(join(site, "package.json"));
    assert.equal(find({ name, cwd }), expected(root));
    assert.equal(fs.existsSync(join(site, "node_modules")), false);
    assert.equal(fs.existsSync(join(root, "node_modules")), false);
  }));

test("create is recursive, scoped, idempotent and does not create thunk children", () =>
  project((root, site) => {
    const opts = { name, cwd: site, create: true };
    const dir = find(opts);
    assert.equal(dir, expected(site));
    assert.ok(fs.statSync(dir).isDirectory());
    const child = find({ ...opts, thunk: true });
    assert.equal(child(), dir);
    assert.equal(
      child("worker", "chunk.json"),
      join(dir, "worker", "chunk.json"),
    );
    assert.deepEqual(fs.readdirSync(dir), []);
    assert.equal(fs.existsSync(join(root, "node_modules")), false);
  }));

test("mixed file inputs use whole components, even with sibling prefixes", () =>
  project((cwd, site, other) => {
    const files = Object.freeze(["app/src/a.ts", join(site, "lib", "b.ts")]);
    assert.equal(find({ cwd, name, files }), expected(site));
    assert.equal(find({ cwd, name, files: files[0] }), expected(site));
    assert.equal(
      find({ cwd, name, files: [files[0], files[0]] }),
      expected(site),
    );
    assert.equal(
      find({ cwd, name, files: [...files, join(other, "c.ts")] }),
      expected(cwd),
    );
    assert.equal(find({ cwd, name, files: [other, site] }), expected(cwd));
    assert.equal(
      find({ cwd, name, files: ["app", "app/src/file"] }),
      expected(site),
    );
  }));

test("a missing package gives no path or thunk", () => {
  const cwd = parse(resolve(".")).root;
  if (!fs.existsSync(join(cwd, "package.json"))) {
    assert.equal(find({ name, cwd }), null);
    assert.equal(find({ name, cwd, thunk: true }), null);
  }
});

test("empty names and non-relative cache paths fail before directory creation", () =>
  project((cwd) => {
    for (const bad of ["", ".", "././", null, 2, undefined])
      assert.throws(() => find({ cwd, name: bad, create: true }), TypeError);
    const child = find({ name, cwd, thunk: true });
    for (const bad of [
      "..",
      "../../outside",
      "part/../outside",
      "..\\outside",
      "/file",
      "\\file",
      "C:outside",
      "bad\0name",
      1,
    ]) {
      assert.throws(() => find({ cwd, name: bad }), TypeError);
      assert.throws(() => child("nested", bad), TypeError);
    }
    assert.equal(child("..cache"), join(expected(cwd), "..cache"));
    assert.equal(fs.existsSync(join(cwd, "node_modules")), false);
    assert.throws(() => find({ cwd, name, files: [] }), TypeError);
  }));

test("mkdir failures are reported to the caller", () =>
  project((cwd) => {
    fs.writeFileSync(join(cwd, "node_modules"), "file");
    assert.equal(find({ name, cwd }), expected(cwd));
    assert.throws(() => find({ name, cwd, create: true }));
  }));
