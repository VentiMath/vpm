"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/jwt-decode-conformance";
const control = fixture + "/node_modules/jwt-decode-app";
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const ids = [
  "e6a1df26-18aa-40a1-bbbe-a6aa95e7b976",
  "local-証明-π-🧮",
  "removed",
];
const rows = ids.slice(0, 2).map((id, n) => ({ id, n }));
const cases = [
  "Mock refresh by UUID",
  "Mock refresh by Unicode ID",
  "Removed mock user",
].map((name, index) => {
  const token =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({ iat: 1794500000, iss: "Fuse", exp: 1795104800, id: ids[index] }) +
    ".fixture";
  return {
    name,
    async make(file) {
      const { default: decode } = await import(pathToFileURL(file));
      return () => {
        const { id } = decode(token);
        return rows.find((row) => row.id === id) ?? null;
      };
    },
    validate(value) {
      assert.equal(value, rows[index] ?? null);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: path.resolve(root, control, "build/jwt-decode.esm.js"),
    vpm: path.join(root, "index.mjs"),
    cases,
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/application.cjs",
      fixture + "/package-lock.json",
      control,
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
