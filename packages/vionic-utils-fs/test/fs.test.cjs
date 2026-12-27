"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const api = require("vionic-utils-fs");
function dir(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-ionic-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
test("ESM and CJS expose the same file operations", async (t) => {
  const root = dir(t),
    e = await import("vionic-utils-fs");
  assert.equal(e.default, api);
  for (const key of Object.keys(api)) assert.equal(e[key], api[key]);
  const parent = path.join(root, "Payload", "Demo.app"),
    file = path.join(parent, "info");
  await e.mkdirp(parent);
  await api.mkdirp(parent);
  await e.writeFile(file, "Δ", { encoding: "utf8" });
  assert.equal(await api.readFile(file, "utf8"), "Δ");
  assert.deepEqual(await e.readdir(parent), ["info"]);
  await api.remove(parent);
  assert.equal(await api.pathExists(file), false);
});
test("relative pruning and selection stay separate with trailing separators", async (t) => {
  const root = dir(t);
  for (const n of ["a", "a/lib", "lib", "z/data"]) {
    fs.mkdirSync(path.join(root, n), { recursive: true });
    fs.writeFileSync(path.join(root, n, "package.xml"), "ok");
  }
  for (const p of [root, root + path.sep, root + path.sep + "." + path.sep]) {
    const seen = [];
    const files = await api.readdirp(p, {
      filter: (item) => item.stats.isFile(),
      walkerOptions: {
        pathFilter: (part) => {
          seen.push(part);
          return path.basename(part) !== "lib";
        },
      },
    });
    assert.deepEqual(
      files.map((x) => path.relative(root, x)),
      [path.join("a", "package.xml"), path.join("z", "data", "package.xml")],
    );
    assert.ok(seen.includes(path.join("a", "lib")));
    assert.ok(!seen.some((n) => n.startsWith("lib" + path.sep)));
  }
});
test("breadth first output stays ordered across multiple batches", async (t) => {
  const root = dir(t);
  for (let i = 0; i < 49; i++) {
    const d = path.join(root, String(i));
    fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, "f"), "");
  }
  const dirs = (await api.readdir(root)).map((name) => path.join(root, name));
  assert.deepEqual(await api.readdirp(root), [
    root,
    ...dirs,
    ...dirs.map((d) => path.join(d, "f")),
  ]);
  const file = path.join(dirs[0], "f");
  assert.deepEqual(await api.readdirp(file), [file]);
});
test("missing roots reject or notify exactly once, including a disappearing child", async (t) => {
  const root = dir(t),
    file = path.join(root, "gone");
  await assert.rejects(api.readdirp(file), { code: "ENOENT" });
  const errors = [];
  const onError = (e) => errors.push(e.code);
  assert.deepEqual(await api.readdirp(file, { onError }), []);
  fs.writeFileSync(file, "");
  assert.deepEqual(
    await api.readdirp(root, {
      onError,
      walkerOptions: {
        pathFilter() {
          fs.unlinkSync(file);
          return true;
        },
      },
    }),
    [root],
  );
  assert.deepEqual(errors, ["ENOENT", "ENOENT"]);
  await assert.rejects(
    api.readdirp(root, {
      filter() {
        throw new Error("filter failed");
      },
      onError,
    }),
    /filter failed/,
  );
});
test("safe access distinguishes files from directories and missing paths", async (t) => {
  const root = dir(t),
    f = path.join(root, "adb");
  assert.equal(await api.statSafe(f), undefined);
  assert.deepEqual(await api.readdirSafe(f), []);
  assert.equal(await api.isExecutableFile(root), false);
  fs.writeFileSync(f, "", { mode: 0o644 });
  assert.equal(await api.pathReadable(f), true);
  assert.equal(await api.pathWritable(f), true);
  assert.deepEqual(await api.readdirSafe(f), []);
  if (process.platform !== "win32")
    assert.equal(await api.isExecutableFile(f), false);
  fs.chmodSync(f, 0o755);
  assert.equal(await api.isExecutableFile(f), true);
});
test(
  "a link is a leaf during discovery but executable lookup follows it",
  { skip: process.platform === "win32" },
  async (t) => {
    const root = dir(t),
      file = path.join(root, "tool"),
      alias = path.join(root, "alias");
    fs.writeFileSync(file, "", { mode: 0o755 });
    fs.symlinkSync("tool", alias);
    fs.symlinkSync(".", path.join(root, "cycle"));
    fs.symlinkSync("missing", path.join(root, "broken"));
    const links = await api.readdirp(root, {
      filter: ({ stats }) => stats.isSymbolicLink(),
    });
    assert.deepEqual(links.map((x) => path.basename(x)).sort(), [
      "alias",
      "broken",
      "cycle",
    ]);
    assert.equal(await api.isExecutableFile(alias), true);
    assert.equal(await api.isExecutableFile(path.join(root, "broken")), false);
  },
);
