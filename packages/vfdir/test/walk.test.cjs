"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { fdir } = require("vfdir");

const tree = async (run) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "vfdir-tests-"));
  try {
    for (const file of [
      "src/(pages)/app.ts",
      "src/entry.ts",
      "src/.draft",
      "src/vendor/skip.js",
      "README",
    ]) {
      const target = path.join(base, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, "");
    }
    await run(base);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
};
async function both(walk, expected) {
  const sorted = [...expected].sort();
  a.deepEqual(walk.sync().sort(), sorted);
  const [one, two] = await Promise.all([
    walk.withPromise(),
    new Promise((resolve, reject) =>
      walk.withCallback((e, r) => (e ? reject(e) : resolve(r))),
    ),
  ]);
  a.deepEqual(one.sort(), sorted);
  a.deepEqual(two.sort(), sorted);
  a.notEqual(one, two);
}
test("builder snapshots, route groups and reusable glob filters", () =>
  tree(async (root) => {
    const { fdir: esm } = await import("vfdir");
    a.equal(esm, fdir);
    const instance = new fdir()
      .withRelativePaths()
      .withPathSeparator("/")
      .glob("src/**/*.ts");
    const all = instance.crawl(root);
    instance.filter((p) => !p.includes("pages"));
    await both(all, ["src/entry.ts", "src/(pages)/app.ts"]);
    await both(instance.crawl(root), ["src/entry.ts"]);
    await both(new fdir().globWithOptions(["*"], { dot: false }).crawl(root), [
      "README",
      "skip.js",
      "app.ts",
      "entry.ts",
    ]);
  }));
test("directory output, depth, separators and pruning before reads", () =>
  tree(async (root) => {
    const opened = [];
    const options = {
      relativePaths: true,
      includeDirs: true,
      fs: {
        readdirSync(p, ...args) {
          opened.push(p);
          return fs.readdirSync(p, ...args);
        },
        readdir(p, ...args) {
          opened.push(p);
          return fs.readdir(p, ...args);
        },
      },
    };
    const walker = new fdir(options)
      .withPathSeparator("\\")
      .exclude((name, p) => {
        a.ok(p.endsWith("\\"));
        return name === "vendor";
      })
      .crawl(root);
    await both(walker, [
      ".",
      "src\\",
      "src\\(pages)\\",
      "src\\(pages)\\app.ts",
      "src\\entry.ts",
      "src\\.draft",
      "README",
    ]);
    a.ok(opened.length > 0 && opened.every((p) => !p.includes("vendor")));
    await both(
      new fdir(options).withMaxDepth(0).withPathSeparator("/").crawl(root),
      [".", "src/", "README"],
    );
    await both(
      new fdir(options).onlyDirs().withPathSeparator("/").crawl(root),
      [".", "src/", "src/(pages)/", "src/vendor/"],
    );
  }));
test("a link to a parent terminates while sibling aliases remain distinct", () =>
  tree(async (root) => {
    const link = (name, target) =>
      fs.symlinkSync(
        path.join(root, target),
        path.join(root, name),
        "junction",
      );
    link("src/(pages)/back", "");
    link("alias", "src");
    link("second", "src");
    const paths = ["src", "alias", "second"].flatMap((d) => [
      d + "/entry.ts",
      d + "/(pages)/app.ts",
    ]);
    const options = {
      relativePaths: true,
      pathSeparator: "/",
      resolveSymlinks: true,
    };
    await both(new fdir(options).glob("**/*.ts").crawl(root), paths);
    await both(
      new fdir({ ...options, excludeSymlinks: true })
        .glob("**/*.ts")
        .crawl(root),
      paths.slice(0, 2),
    );
    await both(
      new fdir(options)
        .exclude((n) => n === "alias")
        .glob("**/*.ts")
        .crawl(root),
      [...paths.slice(0, 2), ...paths.slice(-2)],
    );
  }));
test("read errors can be skipped, predicate errors always propagate", () =>
  tree(async (root) => {
    const missing = path.join(root, "missing");
    await both(new fdir().crawl(missing), []);
    const strict = new fdir().withErrors().crawl(missing);
    a.throws(() => strict.sync(), { code: "ENOENT" });
    await a.rejects(strict.withPromise(), { code: "ENOENT" });
    const bad = new fdir()
      .filter(() => {
        throw Error("filter failed");
      })
      .crawl(root);
    a.throws(() => bad.sync(), /filter failed/);
    await a.rejects(bad.withPromise(), /filter failed/);
  }));
test("asynchronous dispatch is bounded and never calls sync I/O", async () => {
  let outstanding = 0,
    peak = 0;
  const entries = Array.from({ length: 65 }, (_, i) => ({
    name: "d" + i,
    isDirectory: () => true,
  }));
  const files = [
    {
      name: "x",
      isFile: () => true,
      isDirectory: () => false,
      isSymbolicLink: () => false,
    },
  ];
  const fs = {
    readdirSync() {
      throw Error("sync I/O");
    },
    readdir(p, opts, done) {
      a.equal(opts.withFileTypes, true);
      peak = Math.max(peak, ++outstanding);
      setImmediate(() => {
        outstanding--;
        done(null, p === "." ? entries : files);
      });
    },
  };
  const walker = new fdir({ fs }).withErrors();
  const values = await walker.crawl().withPromise();
  a.equal(values.length, 65);
  a.equal(outstanding, 0);
  a.ok(peak > 1 && peak <= 16);
  a.equal((await walker.withMaxFiles(5).crawl().withPromise()).length, 5);
  a.equal(outstanding, 0);
});
test("aborting during a read stops filtering and dispatch", async () => {
  const controller = new AbortController();
  let reads = 0;
  const walk = new fdir({
    fs: {
      readdir(p, opt, done) {
        reads++;
        controller.abort();
        done(null, [{ name: "unexpected" }]);
      },
    },
  })
    .withAbortSignal(controller.signal)
    .crawl();
  a.deepEqual(await walk.withPromise(), []);
  await both(walk, []);
  a.equal(reads, 1);
});
test("strict callback reports one failure with several outstanding reads", async () => {
  let calls = 0;
  const entries = ["a", "b", "c"].map((name) => ({
    name,
    isDirectory: () => true,
  }));
  const walk = new fdir({
    fs: {
      readdir(p, opt, done) {
        setImmediate(() =>
          p === "." ? done(null, entries) : done(Error("unreadable")),
        );
      },
    },
  })
    .withErrors()
    .crawl();
  const error = await new Promise((resolve) =>
    walk.withCallback((e) => {
      calls++;
      resolve(e);
    }),
  );
  a.match(error.message, /unreadable/);
  await new Promise((resolve) => setImmediate(resolve));
  a.equal(calls, 1);
});
test("async and sync reject unsupported non-path output", () => {
  a.throws(() => new fdir({ onlyCounts: true }), TypeError);
  a.throws(() => new fdir({ group: true }), TypeError);
});
test("plain trees need no realpath, even when following links is enabled", () =>
  tree(async (root) => {
    const io = {
      realpath() {
        throw Error("unexpected realpath");
      },
      realpathSync() {
        throw Error("unexpected realpathSync");
      },
    };
    await both(
      new fdir({ resolveSymlinks: true, fs: io }).withErrors().crawl(root),
      ["entry.ts", "app.ts", "skip.js", "README", ".draft"],
    );
  }));
test("a symlinked root still detects a link back to a physical ancestor", () =>
  tree(async (root) => {
    fs.symlinkSync(
      path.join(root, "src"),
      path.join(root, "shortcut"),
      "junction",
    );
    fs.symlinkSync(
      path.join(root, "src"),
      path.join(root, "src/vendor/loop"),
      "junction",
    );
    const crawl = new fdir({
      relativePaths: true,
      resolveSymlinks: true,
      pathSeparator: "/",
    })
      .withErrors()
      .crawl(path.join(root, "shortcut"));
    await both(crawl, [
      "entry.ts",
      ".draft",
      "vendor/skip.js",
      "(pages)/app.ts",
    ]);
  }));
