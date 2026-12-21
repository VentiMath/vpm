"use strict";
const path = require("node:path");
const {
  fixture,
  packages,
  esbuild,
} = require("../mui-material-conformance/paths.cjs");
const names = require("./names.cjs");
const shared = fixture + "/node_modules";
function build(line, browser = false, mode = "production") {
  const app = line === "app",
    own = line === "vpm";
  const alias = require("../mui-system-conformance/aliases.cjs")(
    own || app,
    app ? "app" : "current",
    browser,
  );
  const material = packages + "/vmui-material";
  if (own || app) {
    for (const [key, value] of Object.entries(
      require(material + "/package.json").exports,
    )) {
      if (!value.import) continue;
      const file = path.resolve(
        material,
        browser ? value.import.default : value.require.default,
      );
      alias["@mui/material" + key.slice(1)] = file;
      alias["vmui-material" + key.slice(1)] = file;
    }
  } else {
    alias["@mui/material"] = shared + "/mui-material-current";
  }
  if (browser)
    Object.assign(alias, {
      react: shared + "/react",
      "react-dom": shared + "/react-dom",
    });
  const folder = own
    ? packages + "/vmui-icons-material"
    : app
      ? shared + "/mui-icons-material-app" + (browser ? "/esm" : "")
      : __dirname + "/node_modules/@mui/icons-material";
  const ext = own
    ? browser
      ? ".mjs"
      : ".cjs"
    : browser && !app
      ? ".mjs"
      : ".js";
  for (const name of names) alias["glyph/" + name] = folder + "/" + name + ext;
  const entry =
    names.map((n) => "import " + n + " from 'glyph/" + n + "';").join("\n") +
    "\nconst icons={" +
    names.join(",") +
    "};\n";
  const file =
    shared +
    "/.vpm-icons/" +
    [line, mode, browser ? "browser.js" : "server.cjs"].join("-");
  esbuild.buildSync({
    stdin: {
      contents:
        entry +
        require("node:fs").readFileSync(
          __dirname + (browser ? "/client.jsx" : "/server.jsx"),
          "utf8",
        ),
      loader: "jsx",
      resolveDir: __dirname,
    },
    bundle: true,
    outfile: file,
    alias,
    nodePaths: [shared],
    platform: browser ? "browser" : "node",
    format: browser ? "iife" : "cjs",
    external: browser ? [] : ["react", "react-dom", "react-dom/server"],
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    logLevel: "silent",
  });
  return file;
}
module.exports = { build };
