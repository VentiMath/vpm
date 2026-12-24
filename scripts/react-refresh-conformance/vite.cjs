"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { pathToFileURL } = require("node:url");
const { createRequire } = require("node:module");

// Run the unchanged Vite React plugin with a private resolution tree. All
// packages come from the control install except the requested /babel plugin.
async function scene(replacement, run) {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "vpm-hot-")),
  );
  try {
    const mods = path.join(root, "node_modules");
    fs.mkdirSync(mods);
    for (const pkg of ["vite", "react", "react-dom", "@babel"]) {
      fs.symlinkSync(
        path.join(__dirname, "node_modules", pkg),
        path.join(mods, pkg),
        "junction",
      );
    }
    const source = process.env.VPM_LEAF_INSTALL
      ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules/vreact-refresh")
      : path.resolve(__dirname, "../../packages/vreact-refresh");
    fs.symlinkSync(
      replacement ? source : path.join(__dirname, "node_modules/react-refresh"),
      path.join(mods, "react-refresh"),
      "junction",
    );
    const plugin = path.join(root, "plugin");
    fs.cpSync(
      path.join(__dirname, "node_modules/@vitejs/plugin-react"),
      plugin,
      {
        recursive: true,
        filter: (file) => path.basename(file) !== "node_modules",
      },
    );
    const entry = path.join(plugin, "dist/index.mjs");
    const load = createRequire(entry);
    const resolved = fs.realpathSync(load.resolve("react-refresh/babel"));
    const expected = fs.realpathSync(
      replacement
        ? path.join(source, "index.cjs")
        : require.resolve("react-refresh/babel"),
    );
    require("node:assert/strict").equal(resolved, expected);
    const { default: react } = await import(pathToFileURL(entry).href);
    const plugins = react({ jsxImportSource: "vemotion-react" });
    return await run({ root, plugins });
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}
module.exports = scene;
