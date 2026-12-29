"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
const { folder } = require("../babel-language-conformance/examples.cjs");
const emotion = path.resolve(__dirname, "../../packages/vemotion-react");
async function plugin(replacement) {
  if (!replacement) return (await import("@vitejs/plugin-react")).default;
  return (
    await import(
      pathToFileURL(path.join(folder("vvitejs-plugin-react"), "index.mjs")).href
    )
  ).default;
}
function config(root, plugins) {
  return {
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: "error",
    plugins,
    cacheDir: path.join(root, "cache"),
    server: {
      host: "127.0.0.1",
      port: 0,
      strictPort: false,
      open: false,
      fs: {
        allow: [root, __dirname, path.resolve(__dirname, "../../packages")],
      },
    },
    resolve: {
      dedupe: ["react", "react-dom"],
      alias: { "vemotion-react": emotion },
    },
  };
}
async function scene(replacement, fn) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(__dirname, ".scene-")));
  try {
    return await fn({
      root,
      plugins: (await plugin(replacement))({
        jsxImportSource: "vemotion-react",
      }),
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
module.exports = { scene, config, plugin };
