"use strict";
const path = require("node:path");
const { createRequire } = require("node:module");
const toolkit = createRequire(
  path.resolve(__dirname, "../testing-library-conformance/package.json"),
);
function directory(name) {
  return process.env.VPM_LEAF_INSTALL
    ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules", name)
    : path.resolve(__dirname, "../../packages", name);
}
function chrome() {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => p && require("node:fs").existsSync(p));
  if (!executablePath) throw Error("Set CHROME_BIN for the browser checks");
  return toolkit("playwright-core").chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
}
module.exports = { toolkit, directory, chrome };
