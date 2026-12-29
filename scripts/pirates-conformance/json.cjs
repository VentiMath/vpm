"use strict";
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const json = candidate("vjson5"),
  control = require("json5");
const sync = require("gensync");
function load(lib) {
  let calls = 0;
  const module = rebind(
    require.resolve("./node_modules/@babel/core/lib/config/files/configuration.js"),
    {
      json5: {
        parse(text) {
          calls++;
          return lib.parse(text);
        },
      },
    },
  );
  const read = sync(module.findRootConfig).sync;
  return (dir) => {
    const count = calls;
    try {
      return read(dir, "development", { name: "@babel/register" }).options;
    } catch (error) {
      return error.message;
    } finally {
      assert.equal(calls, count + 1);
    }
  };
}
const a = load(control),
  b = load(json);
const examples = [
  "{/*header*/ $schema:'https://example.org/config',plugins:[['x',{loose:true,}]],}",
  "{comments:false, env:{development:{compact:false,},}, overrides:[{test:'./src',sourceType:'module'}]}",
  '{"sourceMaps":"both","ignore":["node_modules"]}',
  "{ /* invalid */\n presets: [1,,2]}",
  "{ bad: }",
  "{unterminated:'value",
  "{first: 0x}",
  "//no data",
  "null",
  "false",
  "[]",
  "1",
  "'config'",
];
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-json5-"));
try {
  for (const [i, text] of examples.entries()) {
    const cwd = path.join(temp, String(i));
    fs.mkdirSync(cwd);
    fs.writeFileSync(path.join(cwd, "babel.config.json"), text);
    const expected = a(cwd);
    assert.equal(typeof expected, i < 3 ? "object" : "string");
    assert.deepEqual(b(cwd), expected);
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
let pairs = 0;
for (const key of [
  "a",
  "true",
  "$env",
  "_π",
  "α5",
  "z\\u200C",
  "\\u0063fg",
  "'plug-in'",
  '"comma,here"',
  "__proto__",
  "constructor",
  "𐐀",
]) {
  for (const value of [
    "+42",
    "-1.23e+4",
    "0xA0",
    "-0x00",
    "null",
    "true",
    "NaN",
    "-Infinity",
    "'a\\\nb'",
    "'\\u0061\\x62'",
    "[.2,1.,'y',]",
    "{env:{loose:true}}",
  ]) {
    for (const sep of ["", " /*a*/ ", " // heading\r\n", "\uFEFF"]) {
      const text = "{" + sep + key + sep + ":" + sep + value + "," + sep + "}";
      assert.deepEqual(json.parse(text), control.parse(text));
      pairs++;
    }
  }
}
console.log(
  pairs,
  "JSON5 combinations and",
  examples.length,
  "Babel Core config reads matched",
);
