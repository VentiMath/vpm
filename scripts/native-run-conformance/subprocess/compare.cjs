"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const name = "vionic-utils-subprocess";
const local = process.env.VPM_LEAF_INSTALL
  ? path.resolve(process.env.VPM_LEAF_INSTALL, "node_modules", name)
  : path.resolve(__dirname, "../../../packages", name);
const control = path.join(tools, "@ionic/utils-subprocess/dist/index.js");
const cap = (file, deps) =>
  rebind(path.join(tools, "@capacitor/cli/dist", file + ".js"), deps);
const own = candidate(name),
  ref = require(control);

async function callers(api) {
  const cli = cap("util/subprocess", { "@ionic/utils-subprocess": api });
  const r = process.execPath;
  const version = [
    "-e",
    'process.stdout.write("  java 21\\n");process.stderr.write("notice")',
  ];
  assert.equal(await cli.runCommand(r, version), "  java 21\n");
  assert.equal(await cli.getCommandOutput(r, version), "java 21");
  const error = [
    "-e",
    'process.stderr.write("gradle failed Δ\\n");process.exitCode=4',
  ];
  assert.equal(await cli.getCommandOutput(r, error), null);
  await assert.rejects(
    cli.runCommand(r, error),
    (e) => e === "gradle failed Δ\n",
  );
  assert.equal(await cli.isInstalled(r), true);
  assert.equal(await cli.isInstalled("missing-tool-vpm-32abf5"), false);
  const env = { PATH: "~/tools", SDK: "one" };
  assert.equal(
    await cli.getCommandOutput(
      r,
      ["-e", "process.stdout.write(process.env.SDK)"],
      { env },
    ),
    "one",
  );
  const big = "é".repeat(65536);
  assert.equal(
    await cli.runCommand(r, ["-e", 'process.stdout.write("é".repeat(65536))']),
    big,
  );
  const opts = { env: { PATH: "tool" } };
  await new api.Subprocess(r, version, opts).output();
  assert.equal(opts.stdio, api === own ? undefined : "pipe");

  // Exercise the actual IPC caller but replace its destination with a
  // recording child. No telemetry or log writes leave this fixture.
  const trace = [];
  const recorded = rebind(
    api === own ? path.join(local, "index.cjs") : control,
    {
      [api === own ? "node:child_process" : "child_process"]: {
        fork(file, args, options) {
          trace.push([file, args, options.stdio]);
          return {
            send: (data) => trace.push(data),
            disconnect: () => trace.push("disconnect"),
            unref: () => trace.push("unref"),
          };
        },
      },
    },
  );
  const ipc = cap("ipc", {
    "@ionic/utils-subprocess": recorded,
    "./util/cli": { ENV_PATHS: { log: "logs" } },
    "fs-extra": { mkdirp: async () => {}, open: async () => 7 },
  });
  const data = { type: "fixture" };
  await ipc.send(data);
  assert.deepEqual(trace, [
    [process.argv[1], ["📡"], ["ignore", 7, 7, "ipc"]],
    data,
    "disconnect",
    "unref",
  ]);
}

async function windows() {
  const io = { isExecutableFile: async (file) => !file.endsWith(".com") };
  const paths = { getPathParts: (s) => s.split(";") };
  const actual = rebind(path.join(local, "index.cjs"), {
    "node:path": path.win32,
    "vionic-utils-fs": io,
    "vionic-utils-process": paths,
  });
  const original = rebind(control, {
    path: path.win32,
    "@ionic/utils-terminal": { TERMINAL_INFO: { windows: true } },
    "@ionic/utils-fs": io,
    "@ionic/utils-process": paths,
  });
  const saved = process.env.PATHEXT;
  try {
    process.env.PATHEXT = ".COM;.EXE;.CMD";
    const opts = { PATH: "one;two" };
    for (const command of ["adb", "adb.exe", "ADB.CMD", "sdk\\adb"]) {
      assert.deepEqual(
        await actual.findExecutables(command, opts),
        await original.findExecutables(command, opts),
      );
      assert.equal(
        await actual.which(command, opts),
        await original.which(command, opts),
      );
    }
    const custom = { ...opts, PATHEXT: ".BAT;.CMD" };
    assert.equal(await original.which("adb", custom), "one\\adb.exe");
    assert.equal(await actual.which("adb", custom), "one\\adb.bat");
    assert.deepEqual(await actual.findExecutables("adb", custom), [
      "one\\adb.bat",
      "two\\adb.bat",
      "one\\adb.cmd",
      "two\\adb.cmd",
    ]);
  } finally {
    if (saved === undefined) delete process.env.PATHEXT;
    else process.env.PATHEXT = saved;
  }
}

async function main() {
  const samples = [
    "~",
    "~user",
    "~/bin",
    "~\\a",
    "sdk",
    "tool dir",
    "bin/~",
    "",
  ];
  for (let i = 0; i < 512; i++) {
    const value = Array.from(
      { length: 1 + (i % 11) },
      (_, j) => samples[(i * 3 + j) % samples.length],
    ).join(path.delimiter);
    assert.equal(own.convertPATH(value), ref.convertPATH(value));
  }
  await windows();
  for (const api of [ref, own]) await callers(api);
  console.log(
    "512 path cases, Windows suffix order, explicit PATHEXT, unchanged Capacitor commands and isolated IPC passed.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
