"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { candidate, rebind } = require("../fixture.cjs");
const tools = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules",
);
const cli = path.join(tools, "@capacitor/cli"),
  assets = path.join(cli, "assets");
const own = candidate("vtar"),
  reference = require(process.env.VTAR_REFERENCE || path.join(tools, "tar"));

function walk(root) {
  const result = {};
  for (const name of fs.readdirSync(root, { recursive: true })) {
    const file = path.join(root, name),
      stat = fs.lstatSync(file);
    if (stat.isDirectory()) continue;
    assert(stat.isFile());
    result[name] = [stat.mode & 0o777, fs.readFileSync(file)];
  }
  return result;
}
async function extract(tar, root) {
  const temp = path.join(root, "stage");
  fs.mkdirSync(root);
  const { extractTemplate } = rebind(path.join(cli, "dist/util/template.js"), {
    tar,
  });
  const { extractSPMPackageDirectory } = rebind(
    path.join(cli, "dist/util/spm.js"),
    {
      tar,
      "../log": { logger: { info() {} } },
      "fs-extra": {
        ...require(path.join(tools, "fs-extra")),
        mkdtemp: async () => fs.promises.mkdtemp(temp),
      },
    },
  );
  const output = {};
  let count = 0;
  for (const name of fs
    .readdirSync(assets)
    .filter((n) => n.endsWith(".tar.gz"))) {
    const dest = path.join(root, name.slice(0, -7));
    await extractTemplate(path.join(assets, name), dest);
    const snapshot = walk(dest);
    count += Object.keys(snapshot).length;
    await extractTemplate(path.join(assets, name), dest);
    assert.deepEqual(walk(dest), snapshot);
    output[name] = snapshot;
  }
  assert.equal(count, 93);
  const ios = path.join(root, "ios");
  await extractSPMPackageDirectory({
    cli: { assetsDirAbs: assets },
    ios: { nativeProjectDirAbs: path.join(ios, "App"), platformDirAbs: ios },
  });
  output.spm = walk(ios);
  assert(
    output.spm["debug.xcconfig"] &&
      output.spm[path.join("App", "CapApp-SPM", "Package.swift")],
  );
  return output;
}
async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "templates-"));
  try {
    const first = await extract(reference, path.join(dir, "reference"));
    assert.deepEqual(await extract(own, path.join(dir, "vpm")), first);
    console.log(
      "Capacitor templates match across 93 files, repeat extractions and Swift package setup",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
