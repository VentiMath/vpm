"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { join, resolve, parse, relative } = require("node:path");
const { tmpdir } = require("node:os");
const pkg = require("vpkg-dir");

async function project(check) {
  const root = fs.mkdtempSync(join(tmpdir(), "vpkg-test-"));
  try {
    fs.writeFileSync(join(root, "package.json"), "not parsed");
    const nested = join(root, "family tools", "β");
    fs.mkdirSync(nested, { recursive: true });
    await check(root, nested);
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}
async function expectRoot(cwd, expected) {
  assert.equal(pkg.sync(cwd), expected);
  assert.equal(await pkg(cwd), expected);
}

test("require and import expose the same function and named sync lookup", async () => {
  const api = await import("vpkg-dir");
  assert.equal(api.default, pkg);
  assert.equal(api.sync, pkg.sync);
  await expectRoot(undefined, resolve("."));
});
test("a closer manifest appears and disappears without stale hits", () =>
  project(async (root, nested) => {
    const start = join(nested, "src", "components");
    await expectRoot(start, root);
    const filename = join(nested, "package.json");
    fs.writeFileSync(filename, "{}");
    await expectRoot(start, nested);
    await expectRoot(relative(process.cwd(), start), nested);
    fs.unlinkSync(filename);
    await expectRoot(start, root);
  }));
test("files, trailing separators and normalized dot segments", () =>
  project(async (root, nested) => {
    const filename = join(nested, "transform.ts");
    fs.writeFileSync(filename, "");
    await expectRoot(filename, root);
    await expectRoot(nested + "/fake/../", root);
    await expectRoot(join(root, "package.json"), root);
  }));
test("directory impostors do not relocate the package", () =>
  project(async (root, nested) => {
    fs.mkdirSync(join(nested, "package.json"));
    await expectRoot(nested, root);
  }));
test("each concurrent walk retains its own starting directory", () =>
  project(async (root, nested) => {
    fs.writeFileSync(join(nested, "package.json"), "{}");
    const starts = Array.from({ length: 32 }, (_, i) =>
      i % 2 ? nested : root,
    );
    assert.deepEqual(
      await Promise.all(starts.map((d) => pkg(join(d, "src")))),
      starts,
    );
  }));
test("filesystem root is examined exactly as an ordinary candidate", async () => {
  const root = parse(resolve(".")).root;
  const found = fs
    .statSync(join(root, "package.json"), { throwIfNoEntry: false })
    ?.isFile();
  await expectRoot(root, found ? root : null);
});
test("bad paths fail synchronously or reject the promise", async () => {
  for (const bad of [42, {}, "foo\0bar"]) {
    assert.throws(() => pkg.sync(bad), TypeError);
    await assert.rejects(pkg(bad), TypeError);
  }
});
test(
  "symlinks to files qualify and dangling links stop qualifying",
  { skip: process.platform === "win32" },
  () =>
    project(async (root, nested) => {
      const target = join(root, "manifest");
      fs.writeFileSync(target, "{}");
      fs.symlinkSync(target, join(nested, "package.json"));
      await expectRoot(nested, nested);
      fs.unlinkSync(target);
      await expectRoot(nested, root);
    }),
);
