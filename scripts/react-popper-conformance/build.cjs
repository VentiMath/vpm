"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  esbuild = require("esbuild");
const installed =
  process.env.VPM_POPPER_INSTALL &&
  fs.realpathSync(process.env.VPM_POPPER_INSTALL);
const aliases = {
  react: path.join(__dirname, "node_modules/react"),
  "react-dom": path.join(__dirname, "node_modules/react-dom"),
};
for (const name of [
  "vfloating-ui-dom",
  "vfloating-ui-core",
  "vfloating-ui-utils",
  "vreact-fast-compare",
])
  aliases[name] = path.resolve(__dirname, "../../packages/" + name);
aliases["vfloating-ui-utils/dom"] = path.resolve(
  __dirname,
  "../../packages/vfloating-ui-utils/dom.mjs",
);
for (const variant of ["upstream-current", "vpm-current"]) {
  const out =
    (process.env.VPM_POPPER_INSTALL || __dirname) +
    "/node_modules/.vpm-react-popper/" +
    variant;
  fs.mkdirSync(out, { recursive: true });
  const useInstall = installed && variant.startsWith("vpm");
  const built = esbuild.buildSync({
    absWorkingDir: __dirname,
    metafile: true,
    entryPoints: [__dirname + "/browser-entry.jsx"],
    outfile: out + "/browser-entry.js",
    bundle: true,
    platform: "browser",
    format: "iife",
    alias: useInstall
      ? {
          "react-popper": path.join(installed, "node_modules/vreact-popper"),
          react: path.join(installed, "node_modules/react"),
          "react-dom": path.join(installed, "node_modules/react-dom"),
        }
      : {
          ...aliases,
          "react-popper": variant.startsWith("vpm")
            ? path.resolve(__dirname, "../../packages/vreact-popper")
            : path.join(__dirname, "node_modules/react-popper"),
        },
    define: {
      VPM_VARIANT: JSON.stringify(variant),
      "process.env.NODE_ENV": JSON.stringify(
        process.env.VPM_REACT_MODE || "production",
      ),
    },
    logLevel: "silent",
  });
  if (useInstall) {
    const files = Object.keys(built.metafile.inputs).map((f) =>
      fs.realpathSync(path.resolve(__dirname, f)),
    );
    for (const name of [
      "vreact-popper",
      "vreact-fast-compare",
      "vfloating-ui-dom",
    ]) {
      const from =
        fs.realpathSync(path.join(installed, "node_modules", name)) + path.sep;
      if (!files.some((file) => file.startsWith(from)))
        throw Error("Browser missed installed package: " + name);
    }
  }
}
