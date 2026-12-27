"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { candidate, load } = require("./callers.cjs");
const { command } = require("./command.cjs");
const fixture = createRequire(path.join(__dirname, "discovery/package.json"));
const sync = process.env.VPM_LEAF_INSTALL
  ? candidate("vescalade/sync")
  : require("../../packages/vescalade/sync.cjs");
const control = fixture("escalade/sync");

// Run the real lockfile selector. Its first request for version data is
// the observation boundary. No external command, download or write runs.
function detect(search) {
  const stop = new Error("lookup complete");
  const trace = { roots: [], files: [] };
  const update = load(fixture.resolve("update-browserslist-db"), {
    "escalade/sync": (start, visit) => {
      const root = search(start, visit);
      trace.roots.push(root);
      return root;
    },
    fs: {
      existsSync(file) {
        trace.files.push(path.basename(file));
        return fs.existsSync(file);
      },
      readFileSync: fs.readFileSync,
      writeFileSync() {
        assert.fail("unexpected lockfile write");
      },
    },
    child_process: {
      execSync(cmd) {
        trace.command = cmd.trim();
        throw stop;
      },
    },
  });
  try {
    update(() => assert.fail("unexpected update"));
  } catch (error) {
    if (error !== stop) {
      if (!error.browserslist) throw error;
      trace.error = error.message;
    }
  }
  return trace;
}
function startup(search, args) {
  let manifest;
  const run = command({
    "escalade/sync": (start, visit) => {
      manifest = search(start, visit);
      return manifest;
    },
  });
  return { cli: run(args), manifest };
}
async function main() {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-discovery-")),
  );
  const cwd = process.cwd();
  let starts = 0,
    lockfiles = 0,
    walks = 0;
  try {
    const app = path.join(root, "application");
    const manifest = path.join(app, "package.json");
    const nested = path.join(app, "src", "pages", "with space");
    fs.mkdirSync(nested, { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), '{"version":"9.8.7"}');
    fs.writeFileSync(path.join(root, "yarn.lock"), "");
    fs.writeFileSync(manifest, '{"version":"1.2.3"}');
    for (const location of [app, path.dirname(nested), nested]) {
      process.chdir(location);
      for (const args of [
        ["--version"],
        ["init", "--help"],
        ["init", "public", "--save"],
        [],
      ]) {
        const expected = startup(control, args),
          result = startup(sync, args);
        assert.deepEqual(result, expected);
        assert.equal(result.manifest, manifest);
        if (args[0] === "--version") assert.equal(result.cli.output, "1.2.3");
        starts++;
      }
      for (const [choice, match] of [
        [[], null],
        [["bun.lock"], "bun"],
        [["bun.lockb"], "bun"],
        [["package-lock.json"], "npm"],
        [["npm-shrinkwrap.json"], "npm"],
        [["yarn.lock"], "yarn"],
        [["pnpm-lock.yaml"], "pnpm"],
        [["bun.lock", "package-lock.json"], "bun"],
        [["bun.lock", "pnpm-lock.yaml"], "pnpm"],
      ]) {
        for (const file of choice) fs.writeFileSync(path.join(app, file), "");
        const expected = detect(control),
          result = detect(sync);
        assert.deepEqual(result, expected);
        assert.deepEqual(result.roots, [app]);
        if (match) assert.ok(result.command.startsWith(match), result.command);
        else assert.match(result.error, /No lockfile/);
        for (const file of choice) fs.unlinkSync(path.join(app, file));
        lockfiles++;
      }
      for (const source of [
        ".",
        nested,
        manifest,
        path.relative(location, manifest),
      ]) {
        for (const answer of ["package.json", app, "../sibling"]) {
          const record = async (walk) => {
            const visits = [];
            const result = await walk(source, (dir, names) => {
              visits.push([dir, names]);
              return names.includes("package.json") ? answer : false;
            });
            return { visits, result };
          };
          assert.deepEqual(await record(sync), await record(control));
          assert.deepEqual(
            await record(candidate("vescalade")),
            await record(fixture("escalade")),
          );
          walks += 2;
        }
      }
    }
    console.log({ starts, lockfiles, walks });
  } finally {
    process.chdir(cwd);
    fs.rmSync(root, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
