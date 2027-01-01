"use strict";
const assert = require("node:assert/strict");
const { compiler, fields } = require("./compile.cjs");

async function build() {
  const sheets = [];
  for (const line of ["@tailwindcss/typography", "typography-current", "vpm"]) {
    const create = compiler(line);
    const sheet = await create();
    const empty = sheet.build(["not-prose"]);
    assert.doesNotMatch(empty, /\.prose\b/);
    const regular = sheet.build(["prose"]);
    assert.match(regular, /::marker/);
    assert.doesNotMatch(regular, /\.prose-sm\b/);
    const full = sheet.build(fields);
    assert.match(full, /\.prose-sm\b/);
    assert.ok(full.includes(".dark\\:prose-invert"));
    assert.match(full, /\.max-w-none\b/);
    assert.match(full, /\.max-w-6xl\b/);
    assert.match(full, /--tw-prose-invert-pre-bg:/);
    assert.doesNotMatch(full, /undefined|Infinity/);
    if (line !== "@tailwindcss/typography") {
      assert.doesNotMatch(full, /NaN/);
      assert.match(full, /border-top-width: 1px/);
      assert.match(full, /--tw-prose-kbd-shadows: color-mix\(/);
    }
    assert.equal(full, (await create()).build(fields));
    sheets.push(full);
    console.log(line, Buffer.byteLength(full), "compiled bytes");
  }
  return sheets;
}
if (require.main === module)
  build().catch((e) => {
    console.error(String(e).slice(0, 450));
    process.exitCode = 1;
  });
module.exports = build;
