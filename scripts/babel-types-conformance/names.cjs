"use strict";
const globals = require("globals"),
  fs = require("node:fs"),
  path = require("node:path");
// The browser surface is the one in the host lockfile. Later web platform
// additions would change the answer for code that shadows these names.
const later = new Set([
  "ClipboardChangeEvent",
  "CreateMonitor",
  "IntegrityViolationReportBody",
  "QuotaExceededError",
  "Summarizer",
  "Translator",
  "Viewport",
]);
const tables = {
  "builtin-lower": Object.keys(globals.builtin).filter((x) => /^[a-z]/.test(x)),
  "builtin-upper": Object.keys(globals.builtin).filter((x) => /^[A-Z]/.test(x)),
  "browser-upper": Object.keys(globals.browser).filter(
    (x) => /^[A-Z]/.test(x) && !later.has(x),
  ),
};
module.exports = tables;
if (require.main === module) {
  const dir = path.resolve(
    __dirname,
    "../../packages/vbabel-helper-globals/data",
  );
  fs.mkdirSync(dir, { recursive: true });
  for (const [id, values] of Object.entries(tables))
    fs.writeFileSync(
      path.join(dir, id + ".json"),
      JSON.stringify(values) + "\n",
    );
}
