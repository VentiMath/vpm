"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

module.exports = function workspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-root-"));
  const dispose = () => fs.rmSync(root, { recursive: true, force: true });
  try {
    const app = path.join(root, "packages", "site");
    const nested = path.join(app, "src", "views", "editor", "components");
    fs.mkdirSync(nested, { recursive: true });
    for (const dir of [root, app])
      fs.writeFileSync(path.join(dir, "package.json"), "{}");
    return { root, app, nested, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
};
