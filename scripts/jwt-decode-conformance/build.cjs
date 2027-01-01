"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  esbuild = require("esbuild");
const installed = process.env.JWT_CONSUMER && fs.realpathSync(process.env.JWT_CONSUMER);
const outRoot = process.env.JWT_FIXTURES || path.join(__dirname, "node_modules/.vpm-jwt-decode");
for (const variant of [
  "upstream-current",
  "vpm-current",
  "upstream-app",
  "vpm-app",
]) {
  const out = path.join(outRoot, variant);
  fs.mkdirSync(out, { recursive: true });
  const packed = installed && variant.startsWith("vpm");
  const bundle = esbuild.buildSync({
    absWorkingDir: installed || __dirname,
    metafile: true,
    entryPoints: [__dirname + "/browser-entry.js"],
    outfile: out + "/browser-entry.js",
    bundle: true,
    platform: "browser",
    format: "iife",
    alias: {
      "jwt-decode": variant.startsWith("vpm")
        ? packed ? "vjwt-decode" : path.resolve(__dirname, "../../packages/vjwt-decode/index.mjs")
        : path.join(
            __dirname,
            "node_modules",
            variant.endsWith("app") ? "jwt-decode-app" : "jwt-decode",
          ),
    },
    define: {
      VPM_VARIANT: JSON.stringify(variant),
      APP_IMPORT: String(variant.endsWith("app")),
    },
    logLevel: "silent",
  });
  if (packed) {
    const expected = fs.realpathSync(path.join(installed, "node_modules/vjwt-decode/index.mjs"));
    const inputs = Object.keys(bundle.metafile.inputs).map(file => fs.realpathSync(path.resolve(installed, file)));
    require("node:assert/strict").ok(inputs.includes(expected), "missing installed decoder in " + inputs.join(", "));
  }
}
