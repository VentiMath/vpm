"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const find = require("vescalade");
const sync = require("vescalade/sync");

function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vescalade-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const pkg = path.join(root, "work space", "Δ"),
    nested = path.join(pkg, "a.b", "sub"),
    start = path.join(nested, "readme");
  fs.mkdirSync(nested, { recursive: true });
  for (const file of [
    start,
    path.join(pkg, "package.json"),
    path.join(root, "package.json"),
  ])
    fs.writeFileSync(file, "{}");
  return { root, pkg, nested, start };
}
test("module and require entry points agree", async () => {
  assert.equal((await import("vescalade")).default, find);
  assert.equal((await import("vescalade/sync")).default, sync);
});
for (const walk of [find, sync]) {
  const label = walk === sync ? "sync" : "async";
  test(
    label +
      " starts at the containing directory and stops at the nearest manifest",
    async (t) => {
      const { pkg, nested, start } = project(t);
      for (const source of [
        nested,
        start,
        path.relative(process.cwd(), start),
      ]) {
        const steps = [];
        const value = await walk(source, (dir, names) => {
          steps.push(dir);
          assert.ok(Array.isArray(names));
          return names.includes("package.json") ? "package.json" : false;
        });
        assert.equal(value, path.join(pkg, "package.json"));
        assert.deepEqual(steps, [nested, path.dirname(nested), pkg]);
      }
    },
  );
  test(
    label + " resolves dir answers, relative results and observes file changes",
    async (t) => {
      const { nested, root, pkg } = project(t);
      const first = (dir, names) => (names.includes("package.json") ? dir : "");
      assert.equal(await walk(nested, first), pkg);
      fs.unlinkSync(path.join(pkg, "package.json"));
      assert.equal(await walk(nested, first), root);
      assert.equal(
        await walk(nested, () => "../other"),
        path.join(path.dirname(nested), "other"),
      );
    },
  );
  test(label + " visits the root exactly once on a miss", async () => {
    let visits = 0;
    const root = path.parse(process.cwd()).root;
    assert.equal(
      await walk(root, (dir) => {
        assert.equal(dir, root);
        visits++;
      }),
      undefined,
    );
    assert.equal(visits, 1);
  });
  test(
    label + " reports missing paths without visiting the parent",
    async (t) => {
      const { nested, start } = project(t);
      for (const [base, code] of [
        [nested, "ENOENT"],
        [start, "ENOTDIR"],
      ]) {
        await assert.rejects(
          async () => walk(path.join(base, "missing"), () => assert.fail()),
          { code },
        );
      }
    },
  );
  test(
    label + " keeps the symlink path when moving upward",
    { skip: process.platform === "win32" },
    async (t) => {
      const { root, nested } = project(t);
      const link = path.join(root, "link");
      fs.symlinkSync(nested, link, "dir");
      assert.equal(
        await walk(link, (dir, names) =>
          names.includes("package.json") ? dir : false,
        ),
        root,
      );
    },
  );
}
test("async visitor never overlaps the next lookup", async (t) => {
  const { nested, pkg } = project(t);
  let pending = false;
  const result = await find(nested, async (dir) => {
    assert.equal(pending, false);
    pending = true;
    await new Promise((r) => setImmediate(r));
    pending = false;
    return dir === pkg ? dir : undefined;
  });
  assert.equal(result, pkg);
});
test("callbacks and filesystem failures propagate unchanged", async (t) => {
  const { nested } = project(t);
  const error = new Error("stop");
  assert.throws(
    () =>
      sync(nested, () => {
        throw error;
      }),
    (e) => e === error,
  );
  await assert.rejects(
    find(nested, async () => {
      throw error;
    }),
    (e) => e === error,
  );
  assert.throws(() => sync(nested, async () => true), /asynchronous/);
  await assert.rejects(
    find(nested, () => true),
    TypeError,
  );
});
