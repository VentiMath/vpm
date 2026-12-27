"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { candidate, discovery, mobile, rebind } = require("../fixture.cjs");
const { index, base } = require("../settings.cjs");
const { checkArchives } = require("../archive.cjs");
const ini = require("ini"),
  control = require("@ionic/utils-fs"),
  vpm = candidate("vionic-utils-fs");
const sub = require.resolve(
  "../../env-paths-conformance/node_modules/@ionic/utils-subprocess",
);
async function run(io, root) {
  const deps = { "@ionic/utils-fs": io };
  const helper = mobile("utils/fs", deps);
  const sdk = mobile("android/utils/sdk/index", {
    ...deps,
    "../../../utils/fs": helper,
    "./xml": mobile("android/utils/sdk/xml", deps),
  });
  const sdkRoot = path.join(root, "sdk"),
    avdHome = path.join(root, "avd");
  const packages = await sdk.findAllSDKPackages({ root: sdkRoot });
  assert.equal(packages.length, 8);
  const { avds, helpers } = discovery(ini, io);
  const installed = await avds.getInstalledAVDs({ avdHome });
  assert.equal(installed.length, 5);
  await helpers.writeINI(path.join(root, "saved.ini"), base);
  const config = await io.readFile(path.join(root, "saved.ini"), "utf8");
  assert.equal(await helper.isDir(avdHome), true);
  assert.equal(await helper.isDir(path.join(root, "none")), false);
  const processApi = rebind(sub, deps);
  const PATH = ["missing", "other", "bin", "more"]
    .map((n) => path.join(root, n))
    .join(path.delimiter);
  const tools = await processApi.findExecutables("adb", { PATH });
  const preferred = await processApi.which("adb", { PATH });
  assert.equal(tools.length, 2);
  assert.equal(preferred, tools[0]);
  await assert.rejects(processApi.which("absent", { PATH }), {
    code: "ENOENT",
  });
  return { packages, installed, config, tools, preferred };
}
async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-ionic-compare-"));
  try {
    const put = (p, text, mode = 0o644) => {
      const file = path.join(root, p);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text, { mode });
    };
    for (let i = 0; i < 8; i++) {
      const id = "android-" + (29 + i);
      put(
        "sdk/platforms/" + id + "/package.xml",
        '<repository><localPackage path="platforms;' +
          id +
          '"><display-name>' +
          id +
          "</display-name><type-details><api-level>" +
          (29 + i) +
          "</api-level></type-details><revision><major>1</major></revision></localPackage></repository>",
      );
      put("sdk/platforms/" + id + "/lib/package.xml", "not a package");
      put("sdk/sources/" + id + "/a/b/package.xml", "ignored");
    }
    for (let i = 0; i < 5; i++) {
      const id = "Demo_" + i;
      put(
        "avd/" + id + ".ini",
        ini.encode({ ...index, path: path.join(root, "avd", id + ".avd") }),
      );
      put(
        "avd/" + id + ".avd/config.ini",
        ini.encode({ ...base, "avd.ini.displayname": "Demo 📱 " + i }),
      );
    }
    put("avd/bad.ini", "bogus");
    put("other/adb", "");
    put("bin/adb", "", 0o755);
    put("more/adb", "", 0o755);
    const names = [
      "",
      "avd",
      "missing",
      "avd/bad.ini",
      "bin",
      "other",
      "more",
      "other/adb",
      "bin/adb",
      "sdk",
    ];
    let checked = 0;
    for (const n of names) {
      const file = path.join(root, n);
      for (const method of [
        "pathExists",
        "pathReadable",
        "pathWritable",
        "pathExecutable",
        "isExecutableFile",
        "readdirSafe",
      ]) {
        assert.deepEqual(await vpm[method](file), await control[method](file));
        checked++;
      }
    }
    for (const skip of [
      "bin",
      "lib",
      "avd",
      "platforms",
      "package.xml",
      "Demo_2.avd",
      "never",
    ]) {
      for (const kind of ["isDirectory", "isFile", null]) {
        const opts = {
          walkerOptions: { pathFilter: (p) => path.basename(p) !== skip },
          filter: ({ stats }) => (kind ? stats[kind]() : true),
        };
        const files = await control.readdirp(root, opts);
        assert.deepEqual(await vpm.readdirp(root, opts), files);
        checked++;
      }
    }
    const exclude = { walkerOptions: { pathFilter: (p) => p !== "bin" } };
    const slash = root + path.sep;
    assert.ok(
      (await control.readdirp(slash, exclude)).includes(path.join(root, "bin")),
    );
    assert.ok(
      !(await vpm.readdirp(slash, exclude)).includes(path.join(root, "bin")),
    );
    assert.deepEqual(await run(vpm, root), await run(control, root));
    console.log(
      checked,
      "filesystem comparisons, trailing separator correction, SDK, AVD, INI and PATH callers passed",
    );
    await checkArchives({ control: { io: control }, candidate: { io: vpm } });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
