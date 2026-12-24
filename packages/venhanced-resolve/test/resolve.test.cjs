"use strict";
const test = require("node:test"),
  a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  p = require("node:path");
const api = require("venhanced-resolve"),
  { ResolverFactory, CachedInputFileSystem } = api;
function fixture(fn) {
  const root = fs.mkdtempSync(p.join(fs.realpathSync(os.tmpdir()), "vpm-css-"));
  const file = (name, contents = "") => {
    const target = p.join(root, name);
    fs.mkdirSync(p.dirname(target), { recursive: true });
    fs.writeFileSync(
      target,
      typeof contents === "string" ? contents : JSON.stringify(contents),
    );
    return target;
  };
  const cache = new CachedInputFileSystem(fs, 4000);
  const resolver = (options = {}) =>
    ResolverFactory.createResolver({
      fileSystem: cache,
      extensions: [".css"],
      mainFields: ["style"],
      conditionNames: ["style"],
      useSyncFileSystemCalls: true,
      ...options,
    });
  try {
    fn({ file, root, cache, resolver });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
test("ES modules and CommonJS expose the same resolver", async () => {
  const m = await import("venhanced-resolve");
  a.equal(m.default, api);
  a.equal(m.ResolverFactory, ResolverFactory);
  a.equal(m.CachedInputFileSystem, CachedInputFileSystem);
});
test("finds ancestor packages, scoped names, exact files, directory entries and queries", () =>
  fixture(({ root, file, resolver }) => {
    const style = file("node_modules/@sample/preset/base/theme.css");
    file("node_modules/@sample/preset/package.json", {
      style: "./base/theme",
      main: "ignored.js",
    });
    const index = file("src/print/index.css");
    const exact = file("src/plain");
    file("src/plain.css");
    const base = p.join(root, "src");
    const r = resolver();
    a.equal(r.resolveSync({}, base, "@sample/preset"), style);
    a.equal(r.resolveSync({}, base, "./plain"), exact);
    a.equal(r.resolveSync({}, base, "./print/"), index);
    a.equal(r.resolveSync({}, root, index + "?raw#frag"), index + "?raw#frag");
    const files = new Set(),
      missing = new Set();
    let result;
    r.resolve(
      {},
      base,
      "./print?raw#frag",
      { fileDependencies: files, missingDependencies: missing },
      (err, name, info) => {
        a.ifError(err);
        result = name;
        a.equal(info.fragment, "#frag");
        a.equal(info.query, "?raw");
      },
    );
    a.equal(result, index + "?raw#frag");
    a.ok(files.has(index));
    a.ok(missing.has(p.join(base, "print.css")));
  }));
test("uses the first matching condition in declaration order, with import and require separated", () =>
  fixture(({ file, root, resolver }) => {
    file("node_modules/ui/package.json", {
      exports: {
        ".": {
          style: "./theme.css",
          node: { import: "./esm.js", require: "./cjs.js" },
          default: "./web.js",
        },
        "./legacy": { require: "./cjs.js" },
      },
    });
    for (const s of ["theme.css", "esm.js", "cjs.js", "web.js"])
      file("node_modules/ui/" + s);
    for (const [conditions, name] of [
      [["node", "style"], "theme.css"],
      [["node", "import"], "esm.js"],
      [["node", "require"], "cjs.js"],
      [[], "web.js"],
    ]) {
      const r = resolver({ conditionNames: conditions });
      a.equal(p.basename(r.resolveSync({}, root, "ui")), name);
      if (name !== "cjs.js")
        a.throws(() => r.resolveSync({}, root, "ui/legacy"), /not exported/);
    }
  }));
test("honors exact exports before wildcards and keeps invalid targets outside the filesystem", () =>
  fixture(({ root, file, resolver }) => {
    file("node_modules/ui/package.json", {
      exports: {
        "./*": "./general/*.css",
        "./theme/*": "./specific/*.css",
        "./theme/private": null,
        "./theme/invalid": "./../other.css",
        "./encoded": "./%2E%2e/other.css",
        "./deep": "./node_modules/foo.css",
      },
    });
    file("node_modules/ui/general/theme/a.css");
    const best = file("node_modules/ui/specific/a.css");
    file("node_modules/ui/specific/private.css");
    file("node_modules/other.css");
    file("node_modules/ui/node_modules/foo.css");
    const r = resolver();
    a.equal(r.resolveSync({}, root, "ui/theme/a"), best);
    for (const name of [
      "theme/private",
      "theme/invalid",
      "theme/../a",
      "encoded",
      "deep",
      "theme/..%2fother",
    ])
      a.throws(() => r.resolveSync({}, root, "ui/" + name));
  }));
test("cache stores hits and misses, allows targeted refresh and full reset", () =>
  fixture(({ root, file, resolver, cache }) => {
    const r = resolver();
    const run = () => r.resolveSync({}, root, "./future");
    a.throws(run, /resolve/);
    const target = file("future.css");
    a.throws(run, /resolve/);
    cache.purge([target]);
    a.equal(run(), target);
    fs.unlinkSync(target);
    a.equal(run(), target);
    cache.purge();
    a.throws(run, /resolve/);
  }));
test("expired entries are probed again and denied reads do not become misses", async () => {
  let n = 0;
  const watched = new CachedInputFileSystem(
    {
      statSync() {
        n++;
        return n;
      },
    },
    10,
  );
  a.equal(watched.statSync("/x"), 1);
  a.equal(watched.statSync("/x"), 1);
  await new Promise((r) => setTimeout(r, 24));
  a.equal(watched.statSync("/x"), 2);
  const fail = Object.assign(Error("denied"), { code: "EACCES" });
  const fileSystem = new CachedInputFileSystem(
    {
      statSync() {
        throw fail;
      },
    },
    1000,
  );
  a.throws(
    () =>
      ResolverFactory.createResolver({ fileSystem }).resolveSync(
        {},
        "/tmp",
        "./a",
      ),
    (e) => e === fail,
  );
});
test("symlink resolution is configurable, and directory main cycles terminate", () =>
  fixture(({ root, file, resolver }) => {
    const actual = file("themes/blue.css");
    const link = p.join(root, "blue.css");
    fs.symlinkSync(actual, link);
    a.equal(resolver().resolveSync({}, root, "./blue"), actual);
    a.equal(
      resolver({ symlinks: false }).resolveSync({}, root, "./blue"),
      link,
    );
    file("a/package.json", { style: "../b" });
    file("b/package.json", { style: "../a" });
    a.throws(() => resolver().resolveSync({}, root, "./a"), /resolve/);
  }));
test("reports missing packages, malformed manifests and unsupported settings", () =>
  fixture(({ root, file, resolver }) => {
    const r = resolver();
    const errors = [];
    r.hooks.noResolve.tap("audit", (q, e) => errors.push(q.request));
    a.throws(() => r.resolveSync({}, root, "@missing/theme"), /resolve/);
    file("node_modules/malformed/package.json", "{");
    a.throws(() => r.resolveSync({}, root, "malformed"), SyntaxError);
    a.deepEqual(errors, ["@missing/theme", "malformed"]);
    a.throws(() => resolver({ alias: {} }), /Unsupported/);
    a.throws(() => resolver({ useSyncFileSystemCalls: false }), /synchronous/);
  }));
test("result tap waits for the callback and consumer exceptions propagate once", async () => {
  const r = ResolverFactory.createResolver();
  let count = 0;
  a.throws(
    () =>
      r.resolve({}, __dirname, "./" + p.basename(__filename), {}, () => {
        count++;
        throw Error("consumer");
      }),
    /consumer/,
  );
  a.equal(count, 1);
  const steps = [];
  r.hooks.resolveStep.tap("start", () => steps.push("start"));
  r.hooks.result.tapAsync("finish", (result, ctx, cb) =>
    queueMicrotask(() => {
      steps.push("end");
      cb();
    }),
  );
  await new Promise((resolve, reject) =>
    r.resolve({}, __dirname, __filename, (e, s) =>
      e ? reject(e) : resolve(s),
    ),
  );
  a.deepEqual(steps, ["start", "end"]);
});
