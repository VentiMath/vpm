"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const locate = require("node:module").createRequire(
  path.join(
    process.env.VPM_LEAF_INSTALL ||
      path.resolve(__dirname, "../../packages/vtapable"),
    "package.json",
  ),
);
const ours = locate("vtapable");
async function trace(api, seed) {
  const calls = [];
  const key = ["SyncHook", "AsyncSeriesHook", "AsyncSeriesBailHook"][seed % 3];
  const h = new api[key](["request", "context"], "result");
  for (let i = 0; i < 8; i++) {
    const v =
      (seed * 11 + i * 3) % 17 === 0
        ? [false, 0, null, "match"][seed % 4]
        : undefined;
    const spec = { name: "t" + i, stage: ((i * seed) % 5) - 2 };
    if (i > 1 && (seed + i) % 4 === 0) spec.before = ["t1", "t0"];
    const invoke = (x, y) => {
      calls.push([i, x, y]);
      return v;
    };
    if (key === "SyncHook" || (i + seed) % 3 === 0) h.tap(spec, invoke);
    else if ((i + seed) % 3 === 1)
      h.tapAsync(spec, (x, y, done) => done(null, invoke(x, y)));
    else h.tapPromise(spec, async (x, y) => invoke(x, y));
  }
  const result = await h.promise("style", seed);
  return { calls, result };
}
function resolver(control) {
  // Use an isolated module tree so the unmodified resolver imports our hooks by name.
  const tmp = fs.mkdtempSync(
    path.join(fs.realpathSync(os.tmpdir()), "vpm-taps-"),
  );
  try {
    const modules = path.join(tmp, "node_modules");
    fs.mkdirSync(path.join(modules, "tapable"), { recursive: true });
    fs.writeFileSync(
      path.join(modules, "tapable/index.js"),
      "module.exports=require(" +
        JSON.stringify(locate.resolve("vtapable")) +
        ")",
    );
    const dir = path.join(modules, "enhanced-resolve");
    fs.cpSync(path.join(control, "enhanced-resolve"), dir, { recursive: true });
    const api = require(dir);
    const r = api.ResolverFactory.createResolver({
      fileSystem: new api.CachedInputFileSystem(fs, 4000),
      extensions: [".css"],
      mainFields: ["style"],
      conditionNames: ["style"],
      useSyncFileSystemCalls: true,
    });
    a.ok(r.hooks.resolve instanceof ours.AsyncSeriesBailHook);
    const seen = [];
    r.getHook("beforeResolve").tap("first", () => {
      seen.push("before");
    });
    r.hooks.result.tapAsync("found", (result, ctx, done) => {
      seen.push("found");
      done();
    });
    r.hooks.noResolve.tap("miss", () => seen.push("miss"));
    fs.writeFileSync(path.join(tmp, "theme.css"), "");
    a.equal(r.resolveSync({}, tmp, "./theme"), path.join(tmp, "theme.css"));
    a.deepEqual(seen, ["before", "found"]);
    a.throws(() => r.resolveSync({}, tmp, "./absent"), /resolve/);
    a.equal(seen.at(-1), "miss");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
async function main() {
  for (const root of [__dirname, path.join(__dirname, "current")]) {
    const control = path.join(root, "node_modules"),
      api = require(path.join(control, "tapable"));
    for (let seed = 0; seed < 300; seed++)
      a.deepEqual(
        await trace(ours, seed),
        await trace(api, seed),
        "seed " + seed,
      );
    resolver(control);
    console.log(
      "300 ordered dispatch traces and unmodified enhanced-resolve passed with",
      require(path.join(root, "package.json")).dependencies,
    );
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
