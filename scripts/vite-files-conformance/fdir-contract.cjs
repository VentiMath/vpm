"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const assert = require("node:assert/strict");
const { folder, fixture, populate, verify } = require("./caller.cjs");
const { fdir: old } = require("fdir"),
  { fdir: current } = require(folder("vfdir"));
async function compare() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vfdir-compare-"));
  let comparisons = 0;
  try {
    populate(root, fixture.concat([
      "index.html", "public/help.html", "src/pages/main.html",
      "dist/index.html", "node_modules/pkg/demo.html",
      "src/__tests__/test.html", "coverage/summary.html",
    ]));
    fs.mkdirSync(path.join(root, "src/empty"));
    fs.symlinkSync(
      path.join(root, "src/components"),
      path.join(root, "src/alias"),
      "junction",
    );
    fs.symlinkSync(
      path.join(root, "src/entry.ts"),
      path.join(root, "link.ts"),
      "file",
    );
    // Vite's scanner walks HTML entries but prunes generated and test trees.
    const skip = new Set(["dist", "coverage", "__tests__", "node_modules"]);
    const html = (C) => new C()
      .withRelativePaths()
      .exclude((name) => skip.has(name))
      .glob("**/*.html");
    assert.deepEqual(html(current).crawl(root).sync().sort(),
      ["index.html", "public/help.html", "src/pages/main.html"].map(path.normalize));
    const list = [["Vite HTML entries", html]];
    for (const paths of [
      {},
      { relativePaths: true },
      { includeBasePath: true },
    ]) {
      for (const maxDepth of [0, 1, 2, 8]) {
        for (const links of [
          {},
          { excludeSymlinks: true },
          { resolveSymlinks: true },
        ]) {
          for (const output of [
            {},
            { includeDirs: true },
            { includeDirs: true, excludeFiles: true },
            {
              exclude: (n, p) =>
                n === "node_modules" || p.endsWith("Examples/"),
              filters: [(p, isDir) => !isDir && /\.(?:tsx?|css)$/.test(p)],
            },
          ]) {
            const options = {
              ...paths,
              maxDepth,
              ...links,
              ...output,
              pathSeparator: "/",
            };
            list.push([JSON.stringify(options), (C) => new C(options)]);
          }
        }
      }
    }
    list.push(
      [
        "Vite base filter",
        (C) => new C().withBasePath().withDirs().glob("**/*.{ts,tsx}"),
      ],
      ["Vite recursive", (C) => new C().withBasePath().withDirs().glob("**/*")],
      [
        "Full paths",
        (C) =>
          new C()
            .withFullPaths()
            .withErrors()
            .normalize()
            .filter((p) => p.includes("src")),
      ],
      [
        "Aliases",
        (C) => new C().withSymlinks({ resolvePaths: false }).glob("**/*.ts"),
      ],
      [
        "Two filters",
        (C) =>
          new C()
            .withRelativePaths()
            .glob("**/*.tsx", "**/*.ts")
            .filter((p) => !p.endsWith(".test.tsx")),
      ],
      [
        "Custom dot policy",
        (C) =>
          new C()
            .withRelativePaths()
            .globWithOptions(["**/*.tsx"], { dot: false }),
      ],
      [
        "Directories",
        (C) =>
          new C()
            .onlyDirs()
            .exclude((n) => n === "node_modules")
            .withMaxDepth(2),
      ],
    );
    for (const [label, create] of list) {
      const dirs = [root, root + path.sep];
      for (const dir of dirs) {
        const expected = create(old).crawl(dir).sync().sort();
        assert.deepEqual(
          create(current).crawl(dir).sync().sort(),
          expected,
          "sync " + label,
        );
        const base = (await create(old).crawl(dir).withPromise()).sort();
        assert.deepEqual(
          (await create(current).crawl(dir).withPromise()).sort(),
          base,
          "async " + label,
        );
        comparisons += 2;
      }
    }
    console.log("Directory comparisons", comparisons);
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}
compare()
  .then(() => verify("pair"))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
