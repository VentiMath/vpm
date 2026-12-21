"use strict";
const assert = require("node:assert/strict");
const { compile, clean, root } = require("../platform-types.cjs");
const path = require("node:path");
const entry = path.join(root, "packages/vstylex/index.d.mts");
const result = compile({
  files: [path.join(__dirname, "public-types.ts")],
  compilerOptions: {
    module: "ESNext",
    moduleResolution: "Bundler",
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    types: [],
    paths: { "@stylexjs/stylex": [entry] },
  },
});
clean(result);
assert.ok(result.files.includes(entry));
assert.equal(
  result.files.some((file) => file.includes("/@stylexjs/stylex/")),
  false,
);
console.log(
  "Astryx declarations resolve against vstylex in strict bundler mode.",
);
