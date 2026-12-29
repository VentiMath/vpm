"use strict";
const { createRequire } = require("node:module");
const fs = require("node:fs"),
  path = require("node:path");
const entry = path.join(
  __dirname,
  "node_modules/@tailwindcss/node/dist/index.js",
);
const load = createRequire(entry);
const factory = new Function(
  "module",
  "exports",
  "require",
  "__filename",
  "__dirname",
  fs.readFileSync(entry, "utf8"),
);
function optimizer(api) {
  const mod = { exports: {} };
  let loaded = false;
  factory(
    mod,
    mod.exports,
    (request) => {
      if (request !== "magic-string") return load(request);
      loaded = true;
      return api;
    },
    entry,
    path.dirname(entry),
  );
  if (!loaded) throw Error("Tailwind skipped the Magic String import");
  return mod.exports.optimize;
}
module.exports = { optimizer, reference: load("magic-string") };
