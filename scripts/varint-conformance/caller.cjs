"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { fixture } = require("../sass-helpers-conformance/fixture.cjs");
const root = path.resolve(__dirname, "../sass-helpers-conformance");
const installed = fixture(
  root,
  ["varint", "supports-color", "sync-message-port"],
  { varint: process.env.VVARINT_PACKAGE },
);
const source = "$gap: 4px; .editor { .toolbar { gap: $gap * 2; } }";
async function main() {
  const control = require(path.join(root, "node_modules/sass-embedded"));
  const own = installed.load("sass-embedded");
  assert.equal(own.info, control.info);
  assert.match(own.info, /2\.3\.0/);
  const expected = control.compileString(source).css;
  assert.match(expected, /gap: 8px/);
  assert.equal(own.compileString(source).css, expected);
  const compiler = await own.initAsyncCompiler();
  try {
    const sheets = await Promise.all(
      Array.from({ length: 132 }, (_, i) =>
        compiler.compileStringAsync(
          source + ".sheet-" + i + " { z-index: " + i + "; }",
        ),
      ),
    );
    sheets.forEach((sheet, i) => {
      assert.ok(sheet.css.startsWith(expected));
      assert.ok(sheet.css.includes("z-index: " + i + ";"));
    });
  } finally {
    await compiler.dispose();
  }
  console.log(
    "Sass 2.3.0 sync compile and 132 concurrent compiler replies match their requests",
  );
}
main()
  .finally(() => installed.close())
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
