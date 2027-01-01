"use strict";
const a = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const { createRequire } = require("node:module");
const { folder } = require("../babel-language-conformance/examples.cjs");
const {
  load,
  linux,
  image,
  glibc,
  musl,
} = require("../../packages/vdetect-libc/test/linux.fixture.cjs");
const reference = require.resolve("detect-libc"),
  local = folder("vdetect-libc"),
  candidate = require.resolve(local);
const fixtures = [
  {
    name: "lightningcss",
    dir: __dirname,
    prefix: "lightningcss-",
    method: "transform",
  },
  {
    name: "@parcel/watcher",
    dir: path.join(__dirname, "native"),
    prefix: "@parcel/watcher-",
    method: "subscribe",
  },
];
function selection(api, env, fixture) {
  const root = createRequire(path.join(fixture.dir, "package.json"));
  const requests = [];
  env.external = (name, normal) => {
    if (name === "detect-libc") return api;
    if (name.startsWith(fixture.prefix)) {
      requests.push(name);
      return {};
    }
    return normal(name);
  };
  const lib = load(root.resolve(fixture.name), env);
  a.equal(typeof lib[fixture.method], "function");
  a.equal(requests.length, 1);
  return requests[0];
}
function simulated() {
  let count = 0;
  for (const [arch, loader, wide, family] of [
    ["x64", glibc, true, "glibc"],
    ["x64", musl, true, "musl"],
    ["arm64", "/lib/ld-linux-aarch64.so.1", true, "glibc"],
    ["arm64", "/lib/ld-musl-aarch64.so.1", true, "musl"],
    ["arm", "/lib/ld-linux-armhf.so.3", false, "glibc"],
    ["arm", "/lib/ld-musl-armhf.so.1", false, "musl"],
  ]) {
    const tool = family === "glibc" ? "GNU C Library" : "musl libc";
    for (const fixture of fixtures) {
      const suffix =
        family === "musl"
          ? "musl"
          : fixture.name === "@parcel/watcher"
            ? "glibc"
            : arch === "arm"
              ? "gnueabihf"
              : "gnu";
      const expected = fixture.prefix + "linux-" + arch + "-" + suffix;
      for (const file of [reference, candidate]) {
        const env = linux({ arch, exe: image(loader, wide), tool });
        const api = load(file, env);
        a.equal(selection(api, env, fixture), expected);
        a.equal(api.familySync(), family);
        if (file === candidate) {
          a.equal(env.stats.exe, 1);
          a.equal(env.stats.tool + env.stats.commands + env.stats.report, 0);
        }
      }
      count++;
    }
  }
  // With no fallback data, the 32-bit musl executable itself is sufficient.
  const restricted = {
    exe: image("/lib/ld-musl-armhf.so.1", false),
    arch: "arm",
  };
  a.equal(load(reference, linux(restricted)).familySync(), null);
  a.equal(load(candidate, linux(restricted)).familySync(), "musl");
  console.log(
    count,
    "simulated Linux binding names matched across two unmodified callers. Restricted armhf checked separately.",
  );
}
async function real() {
  const old = require(reference),
    own = require(candidate);
  a.equal(own.familySync(), old.familySync());
  a.equal(await own.family(), await old.family());
  a.equal(own.isNonGlibcLinuxSync(), old.isNonGlibcLinuxSync());
  a.equal(own.versionSync(), await own.version());
  if (process.platform === "linux")
    a.ok(["glibc", "musl"].includes(own.familySync()));
  for (const { name, dir, method } of fixtures) {
    const modules = path.join(dir, "node_modules"),
      tmp = fs.mkdtempSync(path.join(modules, ".vpm-loader-"));
    try {
      const dest = path.join(tmp, "node_modules", name);
      fs.cpSync(path.join(modules, name), dest, { recursive: true });
      fs.symlinkSync(
        local,
        path.join(tmp, "node_modules", "detect-libc"),
        "dir",
      );
      const inside = createRequire(path.join(dest, "package.json"));
      a.equal(
        fs.realpathSync(inside.resolve("detect-libc")),
        fs.realpathSync(candidate),
      );
      const original = createRequire(path.join(dir, "package.json"))(name);
      const actual = inside(name);
      a.equal(typeof actual[method], "function");
      if (name === "lightningcss") {
        const css = Buffer.from(
          "@layer app{.score:is(.team,.single){display:flex;color:rgb(255,0,0);background:url(/assets/room.png)}}",
        );
        const transform = (lib) =>
          lib.transform({
            filename: "app.css",
            // Match the minimum CSS targets in the Vite build.
            targets: { edge: 88 << 16, firefox: 78 << 16, chrome: 88 << 16, safari: 14 << 16 },
            code: css,
            minify: true,
            sourceMap: true,
          });
        const result = transform(actual);
        a.match(result.code.toString(), /:is\(\.team,\.single\)/);
        a.ok(JSON.parse(result.map).mappings.length);
        a.deepEqual(result, transform(original));
      } else {
        const project = path.join(tmp, "project"),
          snapshot = path.join(tmp, "snapshot");
        fs.mkdirSync(project);
        await actual.writeSnapshot(project, snapshot, {
          backend: "brute-force",
        });
        fs.writeFileSync(path.join(project, "theme.scss"), ".score {}");
        const events = await actual.getEventsSince(project, snapshot, {
          backend: "brute-force",
        });
        a.ok(
          events.some(
            (e) =>
              e.type === "create" && path.basename(e.path) === "theme.scss",
          ),
        );
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(
    process.platform,
    process.arch,
    own.familySync(),
    "native CSS output and maps matched, watcher detected a new stylesheet",
  );
}
simulated();
real().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
