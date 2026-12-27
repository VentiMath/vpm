"use strict";
require("../../../scripts/check-bun.cjs");
require("../../../scripts/terminal-layout-conformance/prompt-bench.cjs")(
  require("node:path").resolve(__dirname, ".."),
  "core",
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
