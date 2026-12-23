"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const source = fs.readFileSync(process.argv[2]);
assert.equal(
  require("node:crypto").createHash("sha256").update(source).digest("hex"),
  "078212b3697f60b81225b6671bd9da2604497abff0aa8e96e4d46605c02ac9e7",
);
const rows = JSON.parse(source).flatMap((group) => group.encodings);
const labels = Object.fromEntries(
  rows.map(({ name, labels }) => [name, labels.join(" ")]),
);
assert.equal(Object.keys(labels).length, 40);
const text = JSON.stringify(labels, null, 2) + "\n";
const file = path.resolve(__dirname, "../labels.json");
if (process.argv.includes("--write")) fs.writeFileSync(file, text);
assert.equal(fs.readFileSync(file, "utf8"), text);
console.log(
  rows.length,
  "canonical names and",
  rows.flatMap((e) => e.labels).length,
  "labels checked",
);
