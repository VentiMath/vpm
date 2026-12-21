"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { buildSync } = require("esbuild");
const names = require("./names.cjs");
const entry = process.env.VPM_LUCIDE_INSTALL
  ? path.resolve(
      process.env.VPM_LUCIDE_INSTALL,
      "node_modules/vlucide-react/index.mjs",
    )
  : path.resolve(__dirname, "../../packages/vlucide-react/index.mjs");
const dir = path.join(__dirname, "node_modules/.vpm-line-icons");
function build(line, mode = "production", browser = false, picks = names) {
  const source = line === "vpm" ? entry : line;
  const declarations =
    "{" + picks.join(",") + "} from " + JSON.stringify(source) + ";\n";
  const contents = browser
    ? "import " +
      declarations +
      "const icons={" +
      picks.join(",") +
      "};\n" +
      fs.readFileSync(__dirname + "/client.jsx", "utf8")
    : "export " + declarations;
  const outfile = path.join(
    dir,
    line + "-" + mode + (browser ? "-client.js" : "-server.cjs"),
  );
  const { metafile } = buildSync({
    stdin: { contents, resolveDir: __dirname, loader: "jsx" },
    bundle: true,
    platform: browser ? "browser" : "node",
    format: browser ? "iife" : "cjs",
    nodePaths: [path.join(__dirname, "node_modules")],
    outfile,
    metafile: true,
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    external: browser ? [] : ["react"],
    logLevel: "silent",
  });
  return {
    outfile,
    files: Object.values(metafile.outputs).flatMap((output) =>
      Object.keys(output.inputs),
    ),
  };
}
module.exports = {
  entry,
  build,
  load: (line, mode) => require(build(line, mode).outfile),
};
