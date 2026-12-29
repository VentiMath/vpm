"use strict";
const { createRequire } = require("node:module"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const fixtures = path.join(__dirname, "node_modules");
const installed = process.env.VPM_LEAF_INSTALL;
function folder(name) {
  return installed
    ? path.dirname(
        createRequire(path.resolve(installed, "package.json")).resolve(
          name + "/package.json",
        ),
      )
    : path.resolve(__dirname, "../../packages", name);
}
// Give unmodified callers a private Babel graph. No process-wide resolver hooks.
function isolated(replacements, run, base = os.tmpdir()) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(base, "vpm-babel-")));
  let pending;
  const cleanup = () => fs.rmSync(tmp, { recursive: true, force: true });
  try {
    const mods = path.join(tmp, "node_modules"),
      babel = path.join(mods, "@babel");
    fs.mkdirSync(babel, { recursive: true });
    for (const n of fs.readdirSync(fixtures)) {
      if (n === "@babel" || n.startsWith(".")) continue;
      fs.symlinkSync(path.join(fixtures, n), path.join(mods, n), "dir");
    }
    for (const n of fs.readdirSync(path.join(fixtures, "@babel"))) {
      const dest = path.join(babel, n),
        candidate = replacements[n];
      if (candidate) fs.symlinkSync(folder(candidate), dest, "dir");
      else
        fs.cpSync(path.join(fixtures, "@babel", n), dest, {
          recursive: true,
          filter: (p) => !p.endsWith(".map"),
        });
    }
    const req = createRequire(path.join(tmp, "package.json"));
    for (const [id, candidate] of Object.entries(replacements)) {
      const site = createRequire(req.resolve("@babel/traverse"));
      require("node:assert/strict").equal(
        fs.realpathSync(site.resolve("@babel/" + id + "/package.json")),
        fs.realpathSync(path.join(folder(candidate), "package.json")),
      );
    }
    const result = run(req, tmp);
    if (result?.then) {
      pending = Promise.resolve(result).finally(cleanup);
      return pending;
    }
    return result;
  } finally {
    if (!pending) cleanup();
  }
}
module.exports = { isolated, folder };
