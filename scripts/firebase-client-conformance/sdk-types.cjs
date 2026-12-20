"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { compile, clean } = require("../platform-types.cjs");

function check(dir, selected = []) {
  const paths = {};
  if (dir)
    for (const entry of [...selected, "app-types/private"]) {
      const file = entry.endsWith("/private") ? "private" : "index";
      paths["@firebase/" + entry] = [
        path.join(
          dir,
          "node_modules",
          "vfirebase-" + entry.split("/")[0],
          file + ".d.ts",
        ),
      ];
    }
  const result = compile({
    files: [path.join(__dirname, "web-consumer.ts")],
    compilerOptions: {
      module: "ESNext",
      moduleResolution: "Bundler",
      target: "ES2022",
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      types: [],
      paths,
    },
  });
  clean(result);
  const files = result.files.map((f) => f.replaceAll("\\", "/"));
  for (const key of ["auth", "database", "storage", "firestore"])
    assert.ok(files.some((f) => f.includes("/@firebase/" + key + "-compat/")));
  if (dir) {
    for (const [file] of Object.values(paths))
      assert.ok(files.includes(file.replaceAll("\\", "/")), file);
    assert.ok(
      !files.some((f) =>
        selected.some((id) => f.includes("/@firebase/" + id + "/")),
      ),
      "unexpected upstream type copy",
    );
  }
  console.log(
    "Auth, Database, Storage and Firestore declarations checked with " +
      (dir ? "packed VPM types" : "upstream types"),
  );
}
module.exports = check;
