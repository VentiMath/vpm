"use strict";
const path = require("node:path");
const {
  fixture,
  packages,
  esbuild,
} = require("../mui-material-conformance/paths.cjs");
const shared = path.join(fixture, "node_modules");
const app = path.resolve(__dirname, "../date-fns-conformance/node_modules");
const build = (line, browser = false, mode = "production") => {
  const own = line === "vpm";
  const modules =
    line === "current" ? path.join(__dirname, "node_modules") : app;
  const alias = {
    react: shared + "/react",
    "react-dom": shared + "/react-dom",
  };
  if (line !== "current") {
    Object.assign(
      alias,
      require("../mui-system-conformance/aliases.cjs")(true, "app", true),
    );
    for (const name of ["vmui-material", "vdate-fns"]) {
      const dir = packages + "/" + name;
      for (const [sub, options] of Object.entries(
        require(dir + "/package.json").exports,
      )) {
        if (!options.import) continue;
        const target = path.resolve(dir, options.import.default);
        alias[name + sub.slice(1)] = target;
        alias[
          (name === "vdate-fns" ? "date-fns" : "@mui/material") + sub.slice(1)
        ] = target;
      }
    }
  }
  if (!browser) {
    delete alias.react;
    delete alias["react-dom"];
  }
  for (const part of [
    "DateTimePicker",
    "AdapterDateFns",
    "LocalizationProvider",
  ]) {
    const file = own
      ? packages + "/vmui-x-date-pickers/" + part + (browser ? ".mjs" : ".cjs")
      : modules +
        "/@mui/x-date-pickers/" +
        (line === "app" ? "esm/" : "") +
        part +
        "/index." +
        (browser && line === "current" ? "mjs" : "js");
    alias["picker/" + part] = file;
  }
  if (line === "current") alias["date-fns"] = modules + "/date-fns";
  const outfile = path.join(
    shared,
    ".vpm-pickers",
    line + "-" + mode + (browser ? ".js" : ".cjs"),
  );
  esbuild.buildSync({
    entryPoints: [path.join(__dirname, browser ? "client.jsx" : "server.jsx")],
    outfile,
    bundle: true,
    nodePaths: [modules, shared],
    alias,
    platform: browser ? "browser" : "node",
    format: browser ? "iife" : "cjs",
    external: browser ? [] : ["react", "react-dom", "react-dom/server"],
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    logLevel: "silent",
  });
  return outfile;
};
module.exports = { build };
