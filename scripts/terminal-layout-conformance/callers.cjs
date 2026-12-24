"use strict";
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const { createRequire } = require("node:module");
const installed = process.env.VPM_LEAF_INSTALL;
const candidate = installed
  ? createRequire(path.join(installed, "package.json"))
  : (name) => require("../../packages/" + name);

// Inject only at the caller's require boundary. Keep every other dependency
// relative to the original fixture, including its own nested versions.
function load(filename, overrides) {
  const local = createRequire(filename);
  const mod = { exports: {} };
  const execute = vm.runInThisContext(
    "(function(require,module,exports,__dirname,__filename){\n" +
      fs.readFileSync(filename, "utf8") +
      "\n})",
    { filename },
  );
  execute(
    (id) => (Object.hasOwn(overrides, id) ? overrides[id] : local(id)),
    mod,
    mod.exports,
    path.dirname(filename),
    filename,
  );
  return mod.exports;
}
const ionic = require.resolve("@ionic/utils-terminal/dist/format.js");
module.exports = { candidate, load, ionic };
