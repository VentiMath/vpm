"use strict";
// Static translation data only. Read the installed, integrity-pinned comparison fixture.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const source = path.join(__dirname, "args/node_modules/yargs");
const dest = path.resolve(__dirname, "../../packages/vyargs");
const keys = [
  "Commands:",
  "Options:",
  "Examples:",
  "Positionals:",
  "boolean",
  "string",
  "Show help",
  "Show version number",
  "Not enough non-option arguments: got %s, need at least %s",
];
const entries = {};
for (const file of fs.readdirSync(source + "/locales").sort()) {
  const data = JSON.parse(fs.readFileSync(source + "/locales/" + file, "utf8"));
  entries[path.basename(file, ".json")] = Object.fromEntries(
    keys
      .filter((key) => data[key] !== undefined)
      .map((key) => [key, data[key]]),
  );
}
for (const [file, text] of [
  ["messages.json", JSON.stringify(entries, null, 2) + "\n"],
  ["LICENSE.yargs", fs.readFileSync(source + "/LICENSE", "utf8")],
]) {
  if (process.argv.includes("--write"))
    fs.writeFileSync(dest + "/" + file, text);
  else assert.equal(fs.readFileSync(dest + "/" + file, "utf8"), text);
}
