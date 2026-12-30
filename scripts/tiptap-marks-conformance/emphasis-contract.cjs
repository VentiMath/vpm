"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { source } = require("./host.cjs");

function styleCases(spec, name) {
  const [tag, legacy, clear, style] = spec.parseDOM;
  const values = [
    "",
    "normal",
    "bold",
    "bolder",
    "lighter",
    "italic",
    "oblique",
    "inherit",
    "BOLD",
    "400.5",
    "500px",
    "1000",
    "-600",
    ...Array.from({ length: 1000 }, (_, i) => String(i)),
  ];
  assert.equal(tag.tag, name === "bold" ? "strong" : "em");
  return [
    legacy.tag,
    clear.style,
    style.style,
    ...[name, "other"].map((n) => clear.clearMark({ type: { name: n } })),
    ...values.map((value) => [
      legacy.getAttrs({ style: { fontWeight: value, fontStyle: value } }),
      style.getAttrs?.(value),
    ]),
  ];
}

function delimiters(name, expected, candidates) {
  assert.equal(
    fs.readFileSync(source(name) + "/emphasis.cjs", "utf8"),
    fs.readFileSync(__dirname + "/emphasis.cjs", "utf8"),
  );
  let total = 0;
  for (const [family, sign] of [
    ["star", "*"],
    ["underscore", "_"],
  ]) {
    const fence = sign.repeat(name === "bold" ? 2 : 1);
    const samples = [
      "",
      "a",
      "π",
      "🙃",
      sign,
      fence,
      " ",
      "\n",
      "\t",
      " x ",
      "a" + sign + "b",
      "a _x_",
      "  ",
      "x**",
      sign + "x",
      "a\\",
      "x y",
    ];
    const strings = new Set();
    for (const middle of samples)
      for (const before of [
        "",
        "x ",
        "x",
        "(",
        sign,
        "\n",
        fence + "one" + fence + " ",
      ])
        for (const after of [
          "",
          "x",
          "!",
          sign,
          "\n",
          " " + fence,
          " " + fence + "two" + fence,
        ])
          strings.add(before + fence + middle + fence + after);
    for (const a of samples)
      for (const b of samples) for (const c of samples) strings.add(a + b + c);
    function observe(mod, s) {
      const typed = s.match(mod[family + "InputRegex"]);
      return [
        typed && [typed.index, ...typed],
        Array.from(s.matchAll(mod[family + "PasteRegex"]), (m) => [
          m.index,
          ...m,
        ]),
      ];
    }
    for (const s of strings) {
      const want = observe(expected, s);
      for (const mod of candidates)
        assert.deepEqual(observe(mod, s), want, JSON.stringify(s));
    }
    total += strings.size;
  }
  return total;
}
module.exports = { styleCases, delimiters };
