"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { candidate, mobile, rebind } = require("../fixture.cjs");
const api = candidate("vionic-utils-terminal"),
  base = require("@ionic/utils-terminal");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const fixtures = [
  "Pixel 8",
  "Phone 日本",
  "Demo É",
  "裝置",
  "Android 14",
  "iPad 📱",
  "Tablet",
  "Test 2",
  "A",
  "Device #2",
  "\x1b[35mSim\x1b[0m",
];
const devices = fixtures.map((name, i) => ({
  name,
  platform: i % 2 ? "ios" : "android",
  id: "device-" + i,
  sdkVersion: i % 2 ? "18.3" : "35",
  virtual: i % 3 === 0,
}));
function tableCases() {
  let count = 0;
  for (let i = 0; i < fixtures.length; i++) {
    const rows = devices.slice(i).map((d) => [d.name, d.sdkVersion, d.id]);
    for (const headers of [undefined, ["Name", "API", "Target ID"]])
      for (const vsep of [" ", "|", "", ":"])
        for (const hsep of ["", "-", "="]) {
          const opts = { headers, vsep, hsep };
          assert.equal(api.columnar(rows, opts), base.columnar(rows, opts));
          count++;
        }
  }
  for (const text of [
    "Syncing web assets to android",
    "Could not find the web assets directory.",
    "one two\nthree four\n",
    "端末 設定 simulator",
    "Copying to \x1b[32mandroid\x1b[0m app",
  ]) {
    for (const width of [12, 24, 52, 80])
      for (const indentation of [0, 2, 6])
        for (const append of ["", ".."]) {
          const opts = { width, indentation, append };
          assert.equal(api.wordWrap(text, opts), base.wordWrap(text, opts));
          count++;
        }
  }
  for (const name of Object.keys(base.EscapeCode))
    for (const n of [0, 1, 2, 5]) {
      assert.equal(api.EscapeCode[name](n), base.EscapeCode[name](n));
      count++;
    }
  assert.deepEqual(api.TERMINAL_INFO, base.TERMINAL_INFO);
  assert.deepEqual(
    api.CI_ENVIRONMENT_VARIABLES_DETECTED,
    base.CI_ENVIRONMENT_VARIABLES_DETECTED,
  );
  assert.equal(api.TTY_WIDTH, base.TTY_WIDTH);
  for (const p of [
    "dist",
    "./web",
    "../public",
    ".",
    "foo/../www",
    "~/mobile/build",
    "~unrelated/build",
  ]) {
    assert.equal(api.expandPath(p), base.expandPath(p));
    assert.equal(api.prettyPath(p), base.prettyPath(p));
    count += 2;
  }
  return count;
}
async function callerCases(t, dir) {
  const deps = { "@ionic/utils-terminal": t };
  const cli = (name, extras = {}) =>
    rebind(path.join(tools, "@capacitor/cli/dist", name + ".js"), {
      ...deps,
      ...extras,
    });
  const output = (name) =>
    rebind(
      path.join(tools, "@ionic/cli-framework-output/dist", name + ".js"),
      deps,
    );
  const format = mobile("utils/list", deps).formatTargets;
  const out = [];
  for (const selection of [
    [],
    devices,
    devices.slice(1, 4),
    [
      { id: "demo", sdkVersion: "36", platform: "android" },
      { model: "Tablet", platform: "ios", sdkVersion: "17" },
    ],
  ]) {
    const list = {
      devices: selection.filter((d) => !d.virtual),
      virtualDevices: selection.filter((d) => d.virtual),
      errors: [],
    };
    for (const args of [[], ["--virtual"], ["--device"], ["--json"]])
      out.push(format(args, list));
  }
  const common = cli("common");
  const app = {
    webDir: "www",
    webDirAbs: path.join(dir, "www"),
    extConfig: {},
    extConfigName: "capacitor.config.ts",
  };
  out.push(await common.checkWebDir({ app }));
  fs.mkdirSync(app.webDirAbs);
  out.push(await common.checkWebDir({ app }));
  fs.writeFileSync(path.join(app.webDirAbs, "index.html"), "");
  assert.equal(await common.checkWebDir({ app }), null);
  fs.rmSync(app.webDirAbs, { recursive: true, force: true });
  const cliTerm = cli("util/term");
  out.push(cliTerm.isInteractive(), cliTerm.checkInteractive("android"));
  // Exercise the real --list renderer, without invoking a connected device.
  const run = cli("tasks/run", {
    "../log": { output: { write: (text) => out.push(text) } },
    "../common": {
      ...common,
      isValidPlatform: async () => true,
      selectPlatforms: async (_, name) => [name],
    },
    "../util/native-run": {
      getPlatformTargets: async (name) =>
        devices.filter((d) => d.platform === name),
    },
  });
  for (const platform of ["android", "ios"])
    await run.runCommand({}, platform, { list: true, host: "localhost" });
  const logger = output("logger");
  for (const width of [24, 60, 100]) {
    const formatter = logger.createTaggedFormatter({
      tags: new Map([[20, "\x1b[36m[info]\x1b[0m"]]),
      wrap: { width },
    });
    for (const msg of [
      "Syncing web assets to android and updating plugins",
      "Copying project files\nUpdating iOS native dependencies",
      "Updating Android plugins",
    ])
      out.push(formatter({ msg, level: 20 }));
  }
  const saved = t.Cursor.stream,
    stream = { isTTY: true, columns: 80, write: (s) => out.push(s) };
  try {
    t.Cursor.stream = stream;
    const progress = new (output("output").TTYOutputRedrawer)({ stream });
    progress.redraw("Copying project files...\n");
    progress.redraw("Sync complete\r\n");
    progress.clear();
    progress.end();
  } finally {
    t.Cursor.stream = saved;
  }
  return out;
}
async function main() {
  const count = tableCases();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-cli-output-"));
  try {
    const baseline = await callerCases(base, dir);
    assert.deepEqual(await callerCases(api, dir), baseline);
    assert.equal(base.stringWidth("🫠"), 1);
    assert.equal(api.stringWidth("🫠"), 2);
    const original = process.cwd();
    try {
      // Make the home sibling far enough away to exercise home abbreviation.
      const nested = path.join(dir, "a", "b", "c", "d", "e");
      fs.mkdirSync(nested, { recursive: true });
      process.chdir(nested);
      const sibling = os.homedir() + "2";
      assert.equal(api.expandPath(api.prettyPath(sibling)), sibling);
      if (process.platform !== "win32" && os.homedir() !== "/")
        assert.notEqual(base.expandPath(base.prettyPath(sibling)), sibling);
    } finally {
      process.chdir(original);
    }
    console.log(
      count,
      "layout and path comparisons,",
      baseline.length,
      "mobile CLI observations, emoji and sibling path corrections passed",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
