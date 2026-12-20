import path from "node:path";
import assert from "node:assert/strict";
import fs from "node:fs";
const [outdir, info] = process.argv.slice(2);
const { line, platform, entry, appScene, appEntry } = JSON.parse(info);
function moduleFile(name) {
  const dir = path.join(
    import.meta.dirname,
    line === "app" ? "." : "current",
    "node_modules/@capacitor",
    name,
  );
  return path.join(
    dir,
    JSON.parse(fs.readFileSync(path.join(dir, "package.json"))).module,
  );
}
const core = entry || moduleFile("core");
let plugin = false;
const result = await Bun.build({
  entrypoints: [
    path.join(
      import.meta.dirname,
      appScene ? "../capacitor-app-conformance/client.mjs" : "client.mjs",
    ),
  ],
  target: "browser",
  outdir,
  format: "iife",
  define: { HOST_PLATFORM: JSON.stringify(platform) },
  plugins: [
    {
      name: "capacitor-app",
      setup(builder) {
        builder.onResolve({ filter: /^@capacitor\/app$/ }, () => ({
          path: appEntry || moduleFile("app"),
        }));
        builder.onResolve({ filter: /^@capacitor\/core$/ }, (args) => {
          if (args.importer.includes("/@capacitor/app/")) plugin = true;
          return { path: core };
        });
      },
    },
  ],
});
assert.ok(result.success);
if (!appEntry)
  assert.ok(plugin, "the unchanged App plugin must resolve the selected core");
