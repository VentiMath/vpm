import path from "node:path";
import assert from "node:assert/strict";
const [outdir, line, mode = "browser"] = process.argv.slice(2);
const browser = mode === "browser";
const source = path.resolve(
  import.meta.dirname,
  line === "vpm"
    ? "../../packages/vstylex/index.mjs"
    : "node_modules/" + line + "/lib/es/stylex.mjs",
);
let astryx = false;
const output = await Bun.build({
  entrypoints: [
    path.join(import.meta.dirname, browser ? "client.mjs" : "server.mjs"),
  ],
  outdir,
  target: browser ? "browser" : "node",
  format: browser ? "iife" : "cjs",
  external: browser ? [] : ["react", "react-dom", "react-dom/server"],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "compare-stylex",
      setup(builder) {
        builder.onResolve({ filter: /^@stylexjs\/stylex$/ }, ({ importer }) => {
          if (importer.includes("@astryxdesign/core")) astryx = true;
          return { path: source };
        });
      },
    },
  ],
});
assert.ok(output.success);
assert.ok(astryx, "Expected the installed Astryx components to import StyleX");
