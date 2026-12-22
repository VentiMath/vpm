"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { samples, checkMatchers } = require("./margins.cjs");
const redent = require(directory("vredent") + "/index.cjs");
const original = require("redent");
async function verify() {
  const { default: current } = await import("redent-current");
  let count = 0;
  for (const input of samples()) {
    for (const copies of [0, 1, 2, 4])
      for (const options of [
        undefined,
        { indent: "\t" },
        { indent: "> " },
        { indent: "📝", includeEmptyLines: true },
      ]) {
        if (input.includes("\r\n") && options?.includeEmptyLines && copies)
          continue;
        const args = [input, copies, options];
        const got = redent(...args);
        assert.equal(got, original(...args), JSON.stringify(args));
        assert.equal(got, current(...args), JSON.stringify(args));
        count++;
      }
  }
  const crlf = ["  a\r\n\r\n   b", 2, { includeEmptyLines: true }];
  const prefix = ["  a\n   b", 1, { indent: "$&" }];
  for (const ref of [original, current]) {
    assert.equal(ref(...crlf), "  a\r  \n  \r  \n   b");
    assert.equal(ref(...prefix), "a\n b");
  }
  assert.equal(redent(...crlf), "  a\r\n  \r\n   b");
  assert.equal(redent(...prefix), "$&a\n$& b");
  // Audit the bundled replacement independently of the Jest DOM control.
  const { metafile } = require("esbuild").buildSync({
    entryPoints: [directory("vredent") + "/index.cjs"],
    bundle: true,
    write: false,
    metafile: true,
    platform: "browser",
  });
  const entries = Object.keys(metafile.inputs)
    .map((file) => file.replaceAll("\\", "/").split("/").slice(-2).join("/"))
    .sort();
  assert.deepEqual(entries, [
    "vindent-string/index.cjs",
    "vmin-indent/index.cjs",
    "vredent/index.cjs",
    "vstrip-indent/index.cjs",
  ]);
  checkMatchers("vredent");
  console.log(
    count,
    "reindent cases on both versions, literal prefixes, intact CRLF and six Jest DOM messages verified",
  );
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
