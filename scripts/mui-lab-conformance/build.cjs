"use strict";
const path = require("node:path");

const {
  fixture,
  packages,
  esbuild,
} = require("../mui-material-conformance/paths.cjs");
const out = path.join(fixture, "node_modules/.vpm-lab");
const parts = [
  "Masonry",
  "Timeline",
  "TimelineItem",
  "TimelineContent",
  "TimelineOppositeContent",
  "TimelineSeparator",
  "TimelineDot",
  "TimelineConnector",
];
function build(line, browser = false, mode = "production") {
  const own = line === "vpm",
    app = line === "app",
    modules = path.join(fixture, "node_modules");
  const alias =
    own || app
      ? require("../mui-system-conformance/aliases.cjs")(
          true,
          app ? "app" : "current",
          browser,
        )
      : {};
  const material = own || app ? packages + "/vmui-material" : null;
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
  }
  alias["@theme"] = alias["@mui/material/styles"] || "@mui/material/styles";
  const lab = own
    ? packages + "/vmui-lab"
    : path.join(__dirname, "node_modules", app ? "lab-app" : "@mui/lab");
  for (const name of parts)
    alias["lab/" + name] = own
      ? lab + "/" + name + (browser ? ".mjs" : ".cjs")
      : lab +
        "/" +
        (browser && app ? "esm/" : "") +
        name +
        (browser && !app ? "/index.mjs" : "/index.js");
  if (browser)
    Object.assign(alias, {
      react: modules + "/react",
      "react-dom": modules + "/react-dom",
    });
  const dest = path.join(
    out,
    [line, mode, browser ? "browser.js" : "node.cjs"].join("-"),
  );
  esbuild.buildSync({
    entryPoints: [path.join(__dirname, browser ? "client.jsx" : "server.jsx")],
    outfile: dest,
    bundle: true,
    nodePaths: [modules],
    platform: browser ? "browser" : "node",
    format: browser ? "iife" : "cjs",
    alias,
    external: browser ? [] : ["react", "react-dom", "react-dom/server"],
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    logLevel: "silent",
  });
  return dest;
}
module.exports = { build, parts, out };
