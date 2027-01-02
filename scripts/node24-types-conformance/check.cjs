"use strict";

const assert = require("node:assert/strict");
const { fixture } = require("./fixture.cjs");
fixture("vundici-types", ({ prepare, reference, base }) => {
  for (const [id, source] of [
    ["reference", reference],
    ["narrow", base],
  ]) {
    for (const dom of [false, true]) {
      const compile = prepare(id, source, dom);
      for (const mode of ["Bundler", "NodeNext"]) {
        const stats = compile(mode);
        console.log(id, dom ? "web" : "server", mode, stats.webFiles, "Undici declaration files");
      }
    }
  }
  // Prove the negative checks still detect a missing provider when a
  // downstream project skips checking the libraries themselves.
  const missing = prepare("missing", null);
  assert.throws(() => missing("NodeNext", true), /error TS(2339|2578|2554)/);
});
