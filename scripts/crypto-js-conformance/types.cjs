"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { compile, clean } = require("../platform-types.cjs");
const installed = process.argv[2];
const dir = installed ? require("node:fs").realpathSync(installed) : __dirname;
const root = installed
  ? path.join(dir, "node_modules/vcrypto-js")
  : path.resolve(__dirname, "../../packages/vcrypto-js");
for (const [format, resolution] of [
  ["mts", "Bundler"],
  ["mts", "NodeNext"],
  ["cts", "NodeNext"],
]) {
  const result = compile({
    compilerOptions: {
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      target: "ES2022",
      lib: ["ES2022"],
      module: resolution === "Bundler" ? "ESNext" : "NodeNext",
      moduleResolution: resolution,
      types: [],
      paths: installed
        ? {}
        : {
            "vcrypto-js": [root + "/index.d." + format],
            "vcrypto-js/*": [root + "/*.d." + format],
          },
    },
    files: [path.join(dir, "consumer." + format)],
  });
  clean(result);
  for (const file of [
    "index",
    "sha256",
    "hmac-sha256",
    "enc-base64",
    "enc-utf8",
  ]) {
    assert(
      result.files.includes(path.join(root, file + ".d." + format)),
      "Wrong declaration for " + file,
    );
  }
  assert(
    !result.files.some((f) =>
      f.replaceAll("\\", "/").includes("/@types/crypto-js/"),
    ),
  );
}
console.log(
  "Strict ESM, CommonJS and bundler consumers use the expected vcrypto-js declarations",
);
