"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parse } = require("vjson5");
test("ESM and CommonJS return a shared parser", async () => {
  const api = await import("vjson5");
  assert.equal(api.default.parse, parse);
  assert.equal(api.parse, parse);
});
test("nested options, schema, comments and trailing commas", () => {
  assert.deepEqual(
    parse(
      "\ufeff// comment\r\n{ $schema:'http://example.test/a', /*a*/ plugins:[['p',{loose:true,},],],env: { 'dev-local': null }}",
    ),
    {
      $schema: "http://example.test/a",
      plugins: [["p", { loose: true }]],
      env: { "dev-local": null },
    },
  );
  assert.deepEqual(parse('{"comments":false}'), { comments: false });
  assert.deepEqual(parse("/* banner */ [ {}, [], ] // eof"), [{}, []]);
});
test("literal or escaped identifier characters and string continuations", () => {
  assert.deepEqual(
    parse(
      "{\\u0061b\\u0032: 'a\\\r\nb\\\nc\\x21', π: '\\u03C0', 𐐀: 'ok', $: '\\0\\v\\b\\f\\q', default:1}",
    ),
    { ab2: "abc!", π: "π", 𐐀: "ok", $: "\0\v\b\fq", default: 1 },
  );
});
test("signed zeros, hexadecimal, exponents and nonfinite values", () => {
  assert.deepEqual(
    parse(
      "[-0,-0x0,+0xff,0X1A,2.,-2.e-1,+.75,1e+7,Infinity,-Infinity,NaN,-NaN]",
    ),
    [-0, -0, 255, 26, 2, -0.2, 0.75, 1e7, Infinity, -Infinity, NaN, NaN],
  );
});
test("duplicate keys overwrite and prototype names remain ordinary data", () => {
  const data = parse(
    "{__proto__: {marker:2}, constructor: 3, valueOf: false, a:2, a:4}",
  );
  assert.equal(Object.getPrototypeOf(data), Object.prototype);
  assert.equal(data.marker, undefined);
  assert.deepEqual(Object.keys(data), [
    "__proto__",
    "constructor",
    "valueOf",
    "a",
  ]);
  assert.deepEqual(data.__proto__, { marker: 2 });
  assert.equal(data.a, 4);
});
test("revival is post-order, can reenter and delete, and includes the root", () => {
  const keys = [];
  const data = parse("{nested: [1, 2], temp: 1}", function (key, value) {
    assert.equal(this[key], value);
    keys.push(key);
    if (key === "0" || key === "temp") return;
    return key === "1" ? parse("{a:3}") : value;
  });
  assert.deepEqual(keys, ["0", "1", "nested", "temp", ""]);
  assert.deepEqual(data, { nested: [, { a: 3 }] });
  assert.equal(
    parse("true", () => undefined),
    undefined,
  );
});
test("bad tokens, delimiters and escapes are rejected without running code", () => {
  for (const source of [
    "",
    "//end",
    "[,,]",
    "[1,,]",
    "{a:1 b:2}",
    "{3x:2}",
    "{a}",
    "[1}",
    "[",
    "]",
    "{a:undefined}",
    "/*",
    "0x",
    "1+1",
    "0b1",
    "01",
    "00.",
    "1e+",
    "-.",
    ".",
    "0x1.2",
    "tRue",
    "'\\01'",
    "'\\9'",
    "'\\u220'",
    "'\\xq1'",
    "'a\nb'",
    "'a\\",
    "{\\u0031:2}",
    "{a\\u003A:2}",
    "{a:fn()}",
  ]) {
    assert.throws(
      () => parse(source),
      (e) =>
        e instanceof SyntaxError && e.lineNumber >= 1 && e.columnNumber >= 1,
      source,
    );
  }
  assert.throws(() => parse("{\r\n key: [1, \r\n   @]}"), {
    lineNumber: 3,
    columnNumber: 4,
  });
});
test("deep configuration and revival do not consume the JS call stack", () => {
  const depth = 16000;
  let data = parse("[".repeat(depth) + "'ok'" + "]".repeat(depth), (_, v) => v);
  for (let i = 0; i < depth; i++) data = data[0];
  assert.equal(data, "ok");
});
