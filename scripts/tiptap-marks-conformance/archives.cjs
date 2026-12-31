"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const marks = require("./host.cjs"),
  cursors = require("./cursor-host.cjs");
const { pinned } = marks;
const isCursor = (name) => name === "dropcursor" || name === "gapcursor";
const pkg = (name) => (isCursor(name) ? cursors : marks).pkg(name);
const source = (name) => (isCursor(name) ? cursors : marks).source(name);
const work = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "vpm-mark-pack-")),
);
const names = process.argv.slice(2);
assert.ok(
  names.length &&
    names.every((n) =>
      /^(?:(?:sub|super)script|underline|highlight|text-align|link|typography|image|task-item|task-list|bold|italic|strike|code|code-block|blockquote|heading|horizontal-rule|paragraph|hard-break|document|list|extensions|dropcursor|gapcursor|text)$/.test(
        n,
      ),
    ),
);
const tiers = names.some((n) =>
  [
    "gapcursor",
    "dropcursor",
    "code-block",
    "blockquote",
    "heading",
    "paragraph",
    "hard-break",
    "document",
    "list",
    "extensions",
    "text",
    "horizontal-rule",
  ].includes(n),
)
  ? ["current"]
  : ["app", "current"];
function run(cmd, args, cwd = work) {
  return execFileSync(cmd, args, {
    cwd,
    encoding: "utf8",
    timeout: 90000,
    env: {
      ...process.env,
      npm_config_cache: work + "/npm-cache",
      BUN_INSTALL_CACHE_DIR: work + "/bun-cache",
      VPM_INSTALL: cwd,
    },
  });
}
try {
  const packages = {};
  for (const name of names) {
    const [archive] = JSON.parse(
      run("npm", [
        "pack",
        source(name),
        "--json",
        "--ignore-scripts",
        "--offline",
      ]),
    );
    const meta = require(source(name) + "/package.json");
    assert.equal(archive.name, pkg(name));
    assert.deepEqual(
      archive.files.map((f) => f.path).sort(),
      [...meta.files, "package.json"].sort(),
    );
    assert.deepEqual(
      Object.keys(meta.peerDependencies),
      isCursor(name)
        ? ["@tiptap/pm"]
        : [
              "extensions",
              "list",
              "task-item",
              "link",
              "code-block",
              "horizontal-rule",
            ].includes(name)
          ? ["@tiptap/core", "@tiptap/pm"]
          : ["@tiptap/core"],
    );
    assert.deepEqual(meta.dependencies || {}, {});
    packages[pkg(name)] = "file:../" + archive.filename;
    console.log(archive.name, archive.size, "bytes");
  }
  for (const manager of ["npm", "bun"]) {
    if (manager === "bun")
      fs.symlinkSync(
        pinned(tiers[0]) + "/node_modules/@tiptap",
        work + "/editor",
        "dir",
      );
    const dir = work + "/" + manager;
    fs.mkdirSync(dir);
    const npm = manager === "npm",
      lock = dir + (npm ? "/package-lock.json" : "/bun.lock");
    // The application supplies its installed editor host. Omit automatic
    // peer installation so both hosts can use the same offline archives.
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        dependencies: {
          ...packages,
          ...(!npm
            ? {
                "@tiptap/core": "link:../editor/core",
                ...(names.some(isCursor) ||
                names.includes("extensions") ||
                names.includes("list") ||
                names.includes("link") ||
                names.includes("task-item") ||
                names.includes("code-block") ||
                names.includes("horizontal-rule")
                  ? { "@tiptap/pm": "link:../editor/pm" }
                  : {}),
              }
            : {}),
        },
      }),
    );
    const flags = [
      "--offline",
      "--ignore-scripts",
      ...(npm
        ? ["--legacy-peer-deps", "--no-audit", "--no-fund"]
        : ["--omit=peer"]),
    ];
    for (const name of names)
      fs.copyFileSync(
        source(name) + "/test/consumer.mts",
        dir + "/" + name + ".mts",
      );
    fs.writeFileSync(
      dir + "/tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          module: "preserve",
          moduleResolution: "bundler",
          strict: true,
          noEmit: true,
          target: "es2022",
          types: [],
        },
      }),
    );
    let frozen;
    for (const phase of ["fresh", "locked"]) {
      if (frozen)
        fs.rmSync(dir + "/node_modules", { recursive: true, force: true });
      run(
        manager,
        [
          frozen && npm ? "ci" : "install",
          ...(!npm && frozen ? ["--frozen-lockfile"] : []),
          ...flags,
        ],
        dir,
      );
      const text = fs.readFileSync(lock, "utf8");
      if (frozen) assert.equal(text, frozen);
      frozen = text;
      if (!npm)
        fs.rmSync(dir + "/node_modules/@tiptap", {
          recursive: true,
          force: true,
        });
      for (const tier of tiers) {
        const peer = dir + "/node_modules/@tiptap";
        fs.symlinkSync(pinned(tier) + "/node_modules/@tiptap", peer, "dir");
        try {
          for (const name of names)
            for (const runtime of ["node", "bun"])
              run(
                runtime,
                [
                  "subscript",
                  "superscript",
                  "highlight",
                  "underline",
                  "bold",
                  "italic",
                  "strike",
                  "code",
                ].includes(name)
                  ? [__dirname + "/contract.cjs", name, tier]
                  : [__dirname + "/" + name + "-contract.cjs", tier],
                dir,
              );
          try {
            run(
              path.resolve(__dirname, "../../node_modules/.bin/tsc"),
              ["-p", "."],
              dir,
            );
          } catch (e) {
            console.error(e.stdout);
            throw e;
          }
        } finally {
          fs.unlinkSync(peer);
        }
      }
      console.log(
        manager,
        phase,
        tiers.join("+"),
        "Node, Bun and strict consumer types passed",
      );
    }
  }
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
