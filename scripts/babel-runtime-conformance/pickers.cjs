"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const names = ["extends", "objectWithoutPropertiesLoose"];
// Keep Material, the picker entry and React fixed on both sides. Redirect
// exactly the two ESM specifiers that appear in the app's browser build.
exports.aliases = function aliases(own) {
  return Object.fromEntries(
    names.map((name) => {
      const key = "@babel/runtime/helpers/esm/" + name;
      return [
        key,
        own
          ? path.resolve(
              __dirname,
              "../../packages/vbabel-runtime/helpers/" + name + ".mjs",
            )
          : require.resolve(key),
      ];
    }),
  );
};
exports.verify = function verify(own, meta) {
  const files = Object.entries(meta.inputs).filter(([f]) =>
    f.includes("@mui/x-date-pickers/"),
  );
  const used = Object.values(meta.outputs)
    .flatMap((o) => Object.entries(o.inputs))
    .filter(([, m]) => m.bytesInOutput > 0);
  for (const name of names) {
    const alias = own
      ? "vbabel-runtime/helpers/" + name + ".mjs"
      : "@babel/runtime/helpers/esm/" + name + ".js";
    assert.ok(
      files.some(([, m]) => m.imports.some((d) => d.path.endsWith(alias))),
      "no picker import of " + alias,
    );
    assert.ok(
      used.some(([f]) =>
        f.endsWith(own ? alias.replace(".mjs", ".cjs") : alias),
      ),
      "missing bundled helper " + alias,
    );
  }
};
