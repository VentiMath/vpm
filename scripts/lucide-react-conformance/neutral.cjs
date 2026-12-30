"use strict";
// Optional application integration. The caller stays in its own installation.
const assert = require("node:assert/strict");
const path = require("node:path");
const { buildSync } = require("esbuild");
const { renderToStaticMarkup } = require("react-dom/server");
const dir = path.resolve(process.argv[2]);
const modern = path.join(dir, "dist", "icons.mjs");
const file = require("node:fs").existsSync(modern)
  ? modern
  : path.join(dir, "dist", "icons.js");
const theme = require(path.join(dir, "package.json"));
assert.equal(theme.name, "@astryxdesign/theme-neutral");
const modules = path.join(__dirname, "node_modules");
function check(own) {
  const outfile = modules + "/.vpm-line-icons/neutral-" + own + ".cjs";
  const result = buildSync({
    entryPoints: [file],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile,
    metafile: true,
    external: ["react"],
    alias: own
      ? {
          "lucide-react": require("./build.cjs").entry,
        }
      : {},
    nodePaths: [modules],
    logLevel: "silent",
  });
  const inputs = Object.keys(result.metafile.inputs);
  assert.equal(
    inputs.some((s) => s.includes("/node_modules/lucide-react/")),
    !own,
  );
  const { neutralIconRegistry } = require(outfile);
  assert.equal(
    Object.keys(neutralIconRegistry).length,
    file === modern ? 30 : 26,
  );
  return Object.fromEntries(
    Object.entries(neutralIconRegistry).map(([key, element]) => {
      const markup = renderToStaticMarkup(element);
      const root = markup.match(/^<svg ([^>]+)>/)[1];
      assert.match(root, /width="1em"/);
      assert.match(root, /aria-hidden="true"/);
      return [key, root.replace(/ class="[^"]+"/, "")];
    }),
  );
}
assert.deepEqual(check(true), check(false));
console.log(
  "All neutral theme icons matched",
  theme.version,
  "with the original caller.",
);
