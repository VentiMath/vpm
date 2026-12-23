"use strict";
const { directory } = require("./caller.cjs"),
  assert = require("node:assert/strict");
const here = directory("vexodus-bytes"),
  api = require(here);
const controls = [
  require("@exodus/bytes/encoding.js"),
  require("node:module").createRequire(
    __dirname + "/encoding-current/package.json",
  )("bytes-app/encoding.js"),
];
const catalogue = require(here + "/labels.json");
let total = 0;
for (const orig of controls) {
  let labels = 0;
  for (const [name, group] of Object.entries(catalogue)) {
    for (const label of group.split(" ")) {
      for (const key of [label, " \r" + label.toUpperCase() + "\t"]) {
        assert.equal(api.labelToName(key), orig.labelToName(key), key);
        assert.equal(
          api.normalizeEncoding(key),
          orig.normalizeEncoding(key),
          key,
        );
      }
      labels++;
    }
    if (name !== "replacement")
      assert.equal(
        new api.TextDecoder(name).encoding,
        new orig.TextDecoder(name).encoding,
        name,
      );
  }
  assert.equal(labels, 228);
  const vectors = [
    ["utf-8", [0xf0, 0x9f, 0x98, 0x80]],
    ["windows-1252", [0x80, 0x8a, 0x91, 0x9f]],
    ["shift_jis", [0x93, 0xfa, 0x96, 0x7b]],
    ["big5", [0xa4, 0x40]],
    ["gbk", [0xc4, 0xe3, 0xba, 0xc3]],
    ["euc-kr", [0xb0, 0xa1]],
    ["euc-jp", [0xa4, 0xa2]],
    ["utf-16be", [0x03, 0xc0]],
    ["x-user-defined", [127, 128, 255]],
    ["replacement", [0, 1, 2]],
  ];
  for (const [label, bytes] of vectors) {
    const a = Uint8Array.from(bytes);
    assert.equal(
      api.legacyHookDecode(a, label),
      orig.legacyHookDecode(a, label),
      label,
    );
  }
  for (const encoding of [
    "utf-8",
    "utf-16",
    "utf-16be",
    "ascii",
    "windows-1251",
    "x-user-defined",
    "replacement",
  ]) {
    for (let k = 0; k < 256; k++) {
      const payload = Uint8Array.of(
        0xff,
        k,
        0x9f,
        0x91,
        0x20,
        k,
        0xff,
      ).subarray(1, 6);
      assert.equal(
        api.legacyHookDecode(payload, encoding),
        orig.legacyHookDecode(payload, encoding),
        encoding + " " + k,
      );
      total++;
    }
  }
}
const calls = {};
for (const path of [
  "@exodus/bytes/encoding.js",
  "@exodus/bytes/encoding-lite.js",
]) {
  require(path);
  const obj = { ...api };
  for (const key of ["legacyHookDecode", "labelToName", "getBOMEncoding"]) {
    obj[key] = (...args) => {
      calls[key] = (calls[key] ?? 0) + 1;
      return api[key](...args);
    };
  }
  require.cache[require.resolve(path)].exports = obj;
}
const { JSDOM } = require("jsdom");
async function actual() {
  const { window: w } = new JSDOM(
    Buffer.concat([
      Buffer.from("<meta charset=windows-1252><p>"),
      Buffer.from([0x80, 0x20, 0xe9]),
    ]),
  );
  try {
    assert.equal(w.document.querySelector("p").textContent, "€ é");
    const reader = new w.FileReader();
    const done = new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
    });
    reader.readAsText(
      new w.Blob([Uint8Array.of(0xff, 0xfe, 0xc0, 3)]),
      "ascii",
    );
    assert.equal(await done, "π");
    if (w.TextDecoder && w.TextEncoder) {
      const data = new w.TextEncoder().encode("כתיבה 𝛑");
      assert.equal(new w.TextDecoder().decode(data), "כתיבה 𝛑");
    }
    for (const name of ["getBOMEncoding", "labelToName", "legacyHookDecode"])
      assert.ok(calls[name] > 0, name);
    console.log(
      "228 labels per control,",
      total,
      "byte probes plus jsdom document and FileReader passed",
    );
  } finally {
    w.close();
  }
}
actual().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
