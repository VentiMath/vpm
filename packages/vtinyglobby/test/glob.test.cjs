"use strict";
const { test } = require("node:test");
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { pathToFileURL } = require("node:url");
const g = require("vtinyglobby");
async function fixture(run) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vglob-(test)-"));
  const files = [
    "src/(pages)/entry.tsx",
    "src/(pages)/entry.test.tsx",
    "src/.dir/notes.tsx",
    "src/data.ts",
    "src/asset.svg",
    "out/index.html",
    "node_modules/pkg/index.html",
    "index.html",
    ".dot.html",
  ];
  try {
    for (const item of files) {
      const f = path.join(cwd, item);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, "");
    }
    await run(cwd);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}
async function check(spec, opt, expected) {
  a.deepEqual(g.globSync(spec, opt).sort(), expected.slice().sort());
  a.deepEqual((await g.glob(spec, opt)).sort(), expected.slice().sort());
}
test("escape helpers and named exports work for Vite paths", async () => {
  const esm = await import("vtinyglobby");
  for (const key of Object.keys(g)) a.equal(g[key], esm[key]);
  a.equal(g.escapePath("src/(pages)/[draft]"), "src/\\(pages\\)/\\[draft\\]");
  a.ok(!g.isDynamicPattern(g.escapePath("a*b")));
  a.ok(g.isDynamicPattern("!**/x"));
  a.ok(g.isDynamicPattern("abc", { caseSensitiveMatch: false }));
});
test("absolute globs on a literal route and dot option", () =>
  fixture(async (cwd) => {
    const base = g.convertPathToPattern(cwd);
    const patterns = [base + "/src/\\(pages\\)/**/*.tsx", "!**/*.test.*"];
    const options = {
      cwd: pathToFileURL(cwd),
      absolute: true,
      expandDirectories: false,
    };
    await check(patterns, options, [cwd + "/src/(pages)/entry.tsx"]);
    await check("src/**/*.tsx", { cwd, dot: true, ignore: "**/*.test.*" }, [
      "src/(pages)/entry.tsx",
      "src/.dir/notes.tsx",
    ]);
  }));
test("Vite entry scans never read ignored folders", () =>
  fixture(async (cwd) => {
    const opened = [];
    const io = {
      readdirSync(file, ...args) {
        opened.push(file);
        return fs.readdirSync(file, ...args);
      },
      readdir(file, ...args) {
        opened.push(file);
        return fs.readdir(file, ...args);
      },
    };
    await check(
      "**/*.html",
      { cwd, ignore: ["**/out/**", "**/node_modules/**"], fs: io },
      ["index.html"],
    );
    a.ok(
      opened.length >= 2 &&
        !opened.some((p) => /\/(out|node_modules)\//.test(p)),
    );
    opened.length = 0;
    await check("src/*", { cwd, fs: io }, ["src/asset.svg", "src/data.ts"]);
    a.equal(opened.length, 2);
  }));
test("empty input, URL cwd, depth, onlyDirectories and mutable options", () =>
  fixture(async (cwd) => {
    await check([], { cwd }, []);
    await check("!**/*.html", { cwd }, []);
    await check("**/*", { cwd, deep: 0, onlyDirectories: true }, [
      "src/",
      "out/",
      "node_modules/",
    ]);
    await check("src", { cwd, deep: 1 }, ["src/asset.svg", "src/data.ts"]);
    const options = { cwd, absolute: false, patterns: "src/*.ts" };
    const promise = g.glob(options);
    options.absolute = true;
    a.deepEqual(await promise, ["src/data.ts"]);
    await check("src", { cwd, onlyFiles: false, expandDirectories: false }, [
      "src/",
    ]);
  }));
test("link policy and relative paths outside cwd", () =>
  fixture(async (cwd) => {
    fs.symlinkSync(path.join(cwd, "src"), path.join(cwd, "alias"), "junction");
    await check("**/*.ts", { cwd }, ["src/data.ts", "alias/data.ts"]);
    await check("**/*.ts", { cwd, followSymbolicLinks: false }, [
      "src/data.ts",
    ]);
    await check("../src/*.ts", { cwd: cwd + "/out" }, ["../src/data.ts"]);
  }));
test("aborted requests do no I/O and invalid patterns reject", async () => {
  const c = new AbortController();
  c.abort();
  await check("**/*", { signal: c.signal }, []);
  a.throws(() => g.globSync([1]), TypeError);
  await a.rejects(g.glob([null]), TypeError);
  a.throws(() => g.globSync("a".repeat(65537)), RangeError);
});
