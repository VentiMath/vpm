"use strict";
// Build only the Unicode properties required by UAX #9 P1–P3.
// Download paths and the Unicode license are recorded with the package.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.join(__dirname, "..");
function read(file, digest) {
  const data = fs.readFileSync(path.join(process.argv[2], file));
  assert.equal(createHash("sha256").update(data).digest("hex"), digest, file);
  return data.toString("utf8").split(/\r?\n/);
}
const source = read(
  "DerivedBidiClass.txt",
  "d9e23222522551348ea1ccfbb4f62efbf98982afb95840f8959c08ed992c5607",
);
const table = new Uint8Array(0x110000);
const kinds = new Map([
  ["L", 1],
  ["Left_To_Right", 1],
  ["R", 2],
  ["AL", 2],
  ["Right_To_Left", 2],
  ["Arabic_Letter", 2],
  ["B", 3],
  ["LRI", 4],
  ["RLI", 4],
  ["FSI", 4],
  ["PDI", 5],
]);
// Apply broad defaults, then block defaults, then explicit assignments.
for (const prefix of ["# @missing: ", ""]) {
  for (const line of source) {
    if (!line.startsWith(prefix)) continue;
    const match = /^([A-F0-9]+)(?:\.\.([A-F0-9]+))?\s*;\s*(\w+)/.exec(
      line.slice(prefix.length),
    );
    if (match)
      table.fill(
        kinds.get(match[3]) ?? 0,
        parseInt(match[1], 16),
        parseInt(match[2] ?? match[1], 16) + 1,
      );
  }
}
const changes = [];
for (let cp = 0; cp < table.length; cp++)
  if (!cp || table[cp] !== table[cp - 1]) changes.push(cp * 8 + table[cp]);
const filename = path.join(root, "classes.json");
const content = JSON.stringify(changes) + "\n";
if (process.argv.includes("--write")) fs.writeFileSync(filename, content);
else assert.equal(fs.readFileSync(filename, "utf8"), content);
const { getEmbeddingLevels, firstStrong } = require(root)();
for (let cp = 0; cp < table.length; cp++) {
  if (cp >= 0xd800 && cp <= 0xdfff) continue;
  const expected = table[cp] === 1 ? 0 : table[cp] === 2 ? 1 : null;
  assert.equal(firstStrong(String.fromCodePoint(cp)), expected);
}
let automatic = 0,
  forced = 0;
for (const line of read(
  "BidiCharacterTest.txt",
  "045b24d2c8ab066951bd32fe8c6b4de34647f72b5b1c7df0265f24ab53573e01",
)) {
  if (!/^[0-9A-F]/.test(line)) continue;
  const [points, dir, level] = line.split(";");
  const text = String.fromCodePoint(
    ...points.split(" ").map((hex) => parseInt(hex, 16)),
  );
  const result = getEmbeddingLevels(text, ["ltr", "rtl", "auto"][dir]);
  assert.equal(result.paragraphs[0].level, +level, points);
  if (dir === "2") automatic++;
  else forced++;
}
console.log(
  changes.length,
  "direction runs,",
  automatic,
  "automatic and",
  forced,
  "forced paragraph levels checked",
);
