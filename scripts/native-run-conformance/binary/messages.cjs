"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path");
module.exports = function fixtures(bench = false) {
  const result = execFileSync(
    "python3",
    [path.join(__dirname, "fixtures.py"), ...(bench ? ["--bench"] : [])],
    { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
  );
  return Object.fromEntries(
    Object.entries(JSON.parse(result)).map(([name, b64]) => [
      name,
      Buffer.from(b64, "base64"),
    ]),
  );
};
