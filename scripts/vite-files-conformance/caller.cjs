"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
function folder(name) {
  return process.env.VPM_LEAF_INSTALL
    ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules", name)
    : path.join(__dirname, "../../packages", name);
}
const fixture = [
  "src/app/(control-panel)/round.tsx",
  "src/app/(public)/index.tsx",
  "src/app/(control-panel)/round.test.tsx",
  "src/app/(control-panel)/detail/state.ts",
  "src/components/score.tsx",
  "src/components/score.test.tsx",
  "src/components/Logo.svg",
  "src/entry.ts",
  "src/.hidden/round.tsx",
  "src/@theme/color.css",
  "src/app/map.json",
  "src/one space/item.ts",
  "src/components/types.d.ts",
  "src/README.md",
  "src/Examples/END.TS",
  "tools/test.ts",
  "node_modules/skip.js",
  ".env",
];
function populate(root, files) {
  for (const name of files) {
    if (!name || path.isAbsolute(name) || name.split("/").includes(".."))
      throw new Error("Expected relative source names");
    const dst = path.join(root, name);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, "export default 1;\n");
  }
}
// Load the installed callers in a separate module tree. Only the two
// resolution edges under test change, with counters on those boundaries.
function stage(root, mode) {
  const mods = path.join(root, mode, "node_modules");
  fs.mkdirSync(mods, { recursive: true });
  for (const name of [
    "vite",
    ...(mode === "glob" ? [] : ["tinyglobby"]),
    "@rollup/pluginutils",
    ...(mode === "pair" ? [] : ["fdir"]),
  ]) {
    fs.cpSync(
      path.join(__dirname, "node_modules", name),
      path.join(mods, name),
      {
        recursive: true,
        filter: (file) => path.basename(file) !== "node_modules",
      },
    );
  }
  for (const name of [
    "rolldown",
    "lightningcss",
    "postcss",
    "estree-walker",
    "picocolors",
    "fsevents",
  ]) {
    const dir = path.join(__dirname, "node_modules", name);
    if (fs.existsSync(dir))
      fs.symlinkSync(dir, path.join(mods, name), "junction");
  }
  function shim(pkg, target, script) {
    const dst = path.join(mods, pkg);
    fs.mkdirSync(dst);
    fs.writeFileSync(
      path.join(dst, "package.json"),
      JSON.stringify({ name: pkg, main: "./index.cjs" }),
    );
    fs.writeFileSync(
      path.join(dst, "index.cjs"),
      "const original=require(" + JSON.stringify(target) + ");\n" + script,
    );
  }
  const candidate = mode !== "site";
  shim(
    "picomatch",
    candidate ? folder("vpicomatch") : require.resolve("picomatch"),
    "const stats={compile:0,match:0,scan:0};module.exports=Object.assign((...args)=>{stats.compile++;const fn=original(...args);return input=>{stats.match++;return fn(input)}},original,{stats,scan(...args){stats.scan++;return original.scan(...args)}})",
  );
  if (mode === "pair")
    shim(
      "fdir",
      folder("vfdir"),
      "exports.count=0;exports.fdir=class extends original.fdir{crawl(...args){exports.count++;return super.crawl(...args)}}",
    );
  if (mode === "glob") {
    shim(
      "tinyglobby",
      folder("vtinyglobby"),
      "exports.stats={calls:0};exports.glob=(...args)=>{exports.stats.calls++;return original.glob(...args)};exports.globSync=(...args)=>{exports.stats.calls++;return original.globSync(...args)};exports.escapePath=original.escapePath;exports.isDynamicPattern=original.isDynamicPattern;exports.convertPathToPattern=original.convertPathToPattern;",
    );
  }
  return createRequire(path.join(root, mode, "package.json"));
}
const patterns = [
  ["src/**/*.{ts,tsx}", { ignore: "**/*.test.*" }],
  ["src/**/*", { dot: true }],
  ["src/**/*", { deep: 2 }],
  ["src/**/!(*.test).tsx", {}],
  ["src/app/\\(control-panel\\)/**/*.ts*", {}],
  [["src/**", "!**/detail/**", "!**/.hidden/**"], { onlyFiles: false }],
  ["src/**/*.ts", { caseSensitiveMatch: false }],
  ["**/*", { onlyDirectories: true, ignore: ["node_modules", "**/Examples"] }],
  ["src/components", { absolute: true }],
  ["src/**/index.tsx", {}],
  ["src/**/*.{css,json,svg}", { expandDirectories: false }],
  ["src/*/round.tsx", { onlyFiles: true }],
  ["src/components/*", { followSymbolicLinks: false }],
  ["**/round.*", { cwdOffset: "src" }],
  ["src/**/*.test.tsx", { globstar: false }],
  ["**/*.md", { absolute: true, dot: true }],
];
async function scanHtml(vite, config, cwd) {
  const selected = [];
  const server = await vite.createServer({
    ...config,
    server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: {
      force: true,
      rolldownOptions: {
        plugins: [{
          name: "record-html-entries",
          options(options) {
            for (const input of Object.values(options.input)) {
              const file = typeof input === "string" ? input : input.import;
              selected.push(path.relative(cwd, file).replaceAll("\\", "/"));
            }
          },
        }],
      },
    },
  });
  try {
    await server.environments.client.depsOptimizer.scanProcessing;
    assert.deepEqual(selected.sort(), ["index.html", "pages/help.html"]);
    return selected;
  } finally {
    await server.close();
  }
}
async function run(mode, root, files) {
  const request = stage(root, mode),
    cwd = path.join(root, "project");
  const stats = request("picomatch").stats;
  const observations = [];
  const filters = request("@rollup/pluginutils");
  for (const spec of [
    "**/*.svg?react",
    "**/*.{ts,tsx}",
    "src/**/!(*.test).tsx",
    "**/index.tsx",
    "src/app/\\(public\\)/**",
  ]) {
    const filter = filters.createFilter(spec, "**/node_modules/**", {
      resolve: false,
    });
    observations.push(
      files.filter((x) => filter(x)),
      files.filter((x) => filter(x + "?react")),
    );
  }
  assert.ok(stats.match > 0, "Rollup used the instrumented matcher");
  {
    const { globSync, glob } = request("tinyglobby");
    const before = stats.match;
    for (const [spec, { cwdOffset, ...options }] of patterns) {
      const opts = {
        cwd: cwdOffset ? path.join(cwd, cwdOffset) : cwd,
        ...options,
      };
      const sync = globSync(spec, opts).sort();
      const asyncResult = (await glob(spec, opts)).sort();
      assert.deepEqual(asyncResult, sync, JSON.stringify({ spec, opts }));
      observations.push(sync);
    }
    if (mode === "glob")
      assert.equal(request("tinyglobby").stats.calls, patterns.length * 2);
    else assert.ok(stats.match > before && stats.scan > 0);
  }
  if (mode === "pair") assert.ok(request("fdir").count >= patterns.length * 2);
  // Vite uses its own ESM entry, including a real import.meta.glob transform.
  const before = stats.match;
  const vite = await import(
    pathToFileURL(path.join(root, mode, "node_modules/vite/dist/node/index.js"))
      .href
  );
  const config = {
    root: cwd,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: "silent",
    cacheDir: path.join(root, ".cache", mode),
  };
  const resolved = await vite.resolveConfig({ ...config }, "serve");
  const deny = resolved.fsDenyGlob;
  const blocked = [
    ".env",
    ".env.local",
    "folder/cert.pem",
    "src/.git/info",
    "config.CRT",
    "secrets/server.key",
    "keys/server.P12",
    ".config/key.pfx",
    "keys/root.cer",
    "certs/trust.der",
    "project/.npmrc",
    "project/.yarnrc.yml",
    "src/contest.PEM",
  ];
  const allowed = ["src/entry.ts", "src/diagram.svg", "src/key.pem.ts", "src/.github/workflow.yml"];
  const decisions = [...blocked, ...allowed].map((file) => deny(path.join(cwd, file)));
  assert.deepEqual(decisions, [...blocked.map(() => true), ...allowed.map(() => false)]);
  observations.push(decisions);
  assert.ok(stats.match > before);
  if (!process.env.VPM_SOURCE_LIST) {
    const entry = path.join(cwd, "bundle.js");
    const bundle = await vite.build({
      ...config,
      build: {
        write: false,
        minify: false,
        rolldownOptions: {
          input: entry,
          preserveEntrySignatures: "strict",
          output: { format: "es" },
        },
      },
    });
    const file = bundle.output.find((chunk) => chunk.isEntry);
    const data = await import(
      "data:text/javascript;base64," + Buffer.from(file.code).toString("base64")
    );
    assert.ok(data.default.includes("./src/components/score.tsx"));
    assert.ok(!data.default.includes("./src/components/score.test.tsx"));
    observations.push(data.default);
    const beforeScan = mode === "glob" ? request("tinyglobby").stats.calls : 0;
    observations.push(await scanHtml(vite, config, cwd));
    if (mode === "glob") assert.ok(request("tinyglobby").stats.calls > beforeScan);
    const beforeDev = stats.match;
    const count = mode === "pair" ? request("fdir").count : 0;
    const globCount = mode === "glob" ? request("tinyglobby").stats.calls : 0;
    // Production may lower the glob in Rolldown. Dev still needs the JS
    // matcher, scanner and directory walker. Count the dev calls in isolation.
    const server = await vite.createServer({
      ...config,
      server: { middlewareMode: true, watch: null, hmr: false },
      optimizeDeps: { noDiscovery: true },
    });
    try {
      const dev = await server.transformRequest("/bundle.js");
      assert.ok(dev.code.includes("score.tsx"));
      assert.ok(!dev.code.includes("score.test.tsx"));
      const matched = data.default.filter((id) => dev.code.includes(id));
      assert.deepEqual(matched, data.default);
      observations.push(dev.code);
    } finally {
      await server.close();
    }

    if (mode === "matcher") assert.ok(stats.match > beforeDev, "Vite used vpicomatch in dev");
    if (mode === "glob")
      assert.ok(
        request("tinyglobby").stats.calls > globCount,
        "Vite used vtinyglobby",
      );
    if (mode === "pair")
      assert.ok(
        request("fdir").count > count,
        "Vite glob traversal used vfdir",
      );
  }
  console.log(
    mode,
    files.length,
    "source paths",
    stats,
    mode === "pair" ? request("fdir").count + " crawls" : "",
  );
  return observations;
}
async function verify(mode) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "vpm-vite-")));
  try {
    const files = process.env.VPM_SOURCE_LIST
      ? fs.readFileSync(process.env.VPM_SOURCE_LIST, "utf8").trim().split("\n")
      : fixture;
    populate(path.join(root, "project"), files);
    fs.writeFileSync(
      path.join(root, "project/bundle.js"),
      'export default Object.keys(import.meta.glob(["./src/**/*.{ts,tsx}", "!**/*.test.*"], {eager:true, query:"?raw", import:"default"})).sort()',
    );
    if (!process.env.VPM_SOURCE_LIST) {
      for (const name of ["index.html", "pages/help.html", "coverage/skip.html",
            "node_modules/skip.html", "dist/skip.html", "src/__tests__/skip.html"]) {
        const file = path.join(root, "project", name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, '<script type="module">export default 1</script>');
      }
    }
    const baseline = await run("site", root, files),
      result = await run(mode, root, files);
    for (let i = 0; i < baseline.length; i++)
      assert.deepEqual(result[i], baseline[i], "caller comparison " + i);
    console.log(
      "Rollup, tinyglobby and Vite comparisons passed",
      result.length,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
module.exports = { verify, folder, fixture, populate, patterns };
