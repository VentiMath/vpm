"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const name = "vionic-utils-process";
const local = process.env.VPM_LEAF_INSTALL
  ? path.resolve(process.env.VPM_LEAF_INSTALL, "node_modules", name)
  : path.resolve(__dirname, "../../../packages", name);
const control = path.join(tools, "@ionic/utils-process/dist/index.js");
const caller = path.join(tools, "@ionic/utils-subprocess/dist/index.js");

function forPlatform(windows) {
  const flavor = windows ? path.win32 : path.posix;
  const terminal = { TERMINAL_INFO: { windows } };
  const env = { PATH: ["first", "second", ""].join(flavor.delimiter) };
  const own = rebind(path.join(local, "index.cjs"), {
    "node:process": { platform: windows ? "win32" : "linux", env },
    "node:path": flavor,
  });
  const ref = rebind(control, {
    path: flavor,
    "@ionic/utils-terminal": terminal,
  });
  assert.deepEqual(own.getPathParts(), ["first", "second", ""]);
  env.PATH = "changed";
  assert.deepEqual(own.getPathParts(), ["changed"]);
  delete env.PATH;
  assert.deepEqual(own.getPathParts(), [""]);
  const dirs = [
    "",
    "first dir",
    "C:/mobile",
    "åß",
    "",
    "first dir",
    "/sdk",
    "tail",
    " ",
  ];
  const keys = [
    "Path",
    "path",
    "PATH",
    "TEMP",
    "temp",
    "JAVA_HOME",
    "Home",
    "PATHEXT",
    "",
  ];
  for (let i = 0; i < 512; i++) {
    const list = Array.from(
      { length: (i % 12) + 1 },
      (_, n) => dirs[(n * 5 + i) % dirs.length],
    );
    const joined = list.join(flavor.delimiter);
    assert.deepEqual(own.getPathParts(joined), ref.getPathParts(joined));
    const sources = Array.from({ length: (i % 5) + 1 }, (_, j) =>
      Object.freeze({
        [keys[(i + j) % keys.length]]: String(j),
        [keys[(i * 3 + 2 * j) % keys.length]]: j % 3 ? joined : undefined,
      }),
    );
    const a = own.createProcessEnv(...sources),
      b = ref.createProcessEnv(...sources);
    assert.deepEqual(Object.entries(a), Object.entries(b));
    for (const k of keys) {
      assert.equal(a[k], b[k]);
      assert.equal(k in a, k in b);
    }
  }
  const vars = JSON.parse('{"__proto__":"sdk"}');
  assert.equal(Object.hasOwn(ref.createProcessEnv(vars), "__proto__"), false);
  assert.equal(own.createProcessEnv(vars).__proto__, "sdk");
  return { own, ref, terminal, flavor };
}

async function discovery(api, { terminal, flavor }) {
  const sub = rebind(caller, {
    "@ionic/utils-process": api,
    "@ionic/utils-terminal": terminal,
    path: flavor,
    os: { homedir: () => "/fixture" },
    "@ionic/utils-fs": {
      isExecutableFile: async (p) =>
        p.endsWith("adb.exe") || p.endsWith("adb.cmd") || p.endsWith("adb"),
    },
  });
  const env = api.createProcessEnv({
    PATH: ["first", "second dir", "~/tools"].join(flavor.delimiter),
    TEMP: "temp",
  });
  const { env: child } = new sub.Subprocess("adb", [], { env }).options;
  assert.equal(child.PATH, env.PATH.replace("~", "/fixture"));
  assert.ok(env.PATH.includes("~"));
  const all = await sub.findExecutables("adb", child);
  const suffixes = terminal.TERMINAL_INFO.windows ? [".exe", ".cmd"] : [""];
  assert.deepEqual(
    all,
    suffixes.flatMap((s) =>
      ["first", "second dir", "/fixture/tools"].map((d) =>
        flavor.join(d, "adb" + s),
      ),
    ),
  );
  assert.equal(await sub.which("adb", child), all[0]);
  return [Object.entries(child), all];
}
async function childCheck(api) {
  const sub = rebind(caller, { "@ionic/utils-process": api });
  const cli = rebind(
    path.join(tools, "@capacitor/cli/dist/util/subprocess.js"),
    { "@ionic/utils-subprocess": sub },
  );
  const env = api.createProcessEnv(
    { PATH: "sdk", VPM_MODE: "dev" },
    { VPM_MODE: "build" },
  );
  const output = await cli.getCommandOutput(
    process.execPath,
    [
      "-e",
      "process.stdout.write(JSON.stringify([process.env.PATH,process.env.VPM_MODE]))",
    ],
    { env },
  );
  assert.deepEqual(JSON.parse(output), ["sdk", "build"]);
}
async function main() {
  const saved = process.env.PATHEXT;
  try {
    // utils-subprocess 3.0.1 reads the active suffix list from the host.
    process.env.PATHEXT = ".EXE;.CMD";
    for (const windows of [false, true]) {
      const scenario = forPlatform(windows);
      assert.deepEqual(
        await discovery(scenario.own, scenario),
        await discovery(scenario.ref, scenario),
      );
    }
  } finally {
    if (saved === undefined) delete process.env.PATHEXT;
    else process.env.PATHEXT = saved;
  }
  await childCheck(require(control));
  await childCheck(candidate(name));
  console.log(
    "1,024 merges and path splits, POSIX and Windows discovery, Capacitor 8.2.0 real child environment passed.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
