"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const M = require("vwhatwg-mimetype");
test("direct, destructured and default forms resolve one class", async () => {
  const mod = await import("vwhatwg-mimetype");
  for (const C of [mod.default, mod.MIMEType, M.MIMEType]) assert.equal(C, M);
  assert.ok(M.parse("text/HTML") instanceof M);
});
test("HTTP whitespace, first valid duplicate and quoted delimiters", () => {
  const m = new M(
    ' \tTeXt/HTmL  ; BAD;Charset="UTF-8";charset=utf-16;X="a;b\\"c"xyz;Empty="";c=;c=yes ;pi=π\r\n',
  );
  assert.equal(m.type, "text");
  assert.equal(m.subtype, "html");
  assert.ok(m.isHTML());
  assert.equal(m.parameters.size, 4);
  assert.equal(m.parameters.get("CHARSET"), "UTF-8");
  assert.equal(String(m), 'text/html;charset=UTF-8;x="a;b\\"c";empty="";c=yes');
  assert.deepEqual([...new M(String(m)).parameters], [...m.parameters]);
  assert.equal(new M('x/y;q="trailing\\').parameters.get("q"), "trailing\\");
});
test("invalid essence throws or returns null and cannot overwrite a component", () => {
  for (const item of [
    "",
    "/",
    "text/",
    "image /png",
    "text /xml",
    "tK/plain",
    "t/a/b",
    "text/\vfoo",
    "a/;x=y",
    "a/😀",
    "\ftext/html",
  ]) {
    assert.equal(M.parse(item), null, item);
    assert.throws(() => new M(item), Error);
  }
  const m = new M("text/plain");
  assert.throws(() => (m.type = "bad name"));
  assert.throws(() => (m.subtype = ""));
  assert.equal(m.essence, "text/plain");
  m.type = "Application";
  m.subtype = "Rss+XML";
  assert.equal(m.essence, "application/rss+xml");
  assert.ok(m.isXML());
});
test("parameter updates keep the validation boundary in callbacks and chained calls", () => {
  const m = new M("text/javascript");
  const p = m.parameters;
  assert.equal(m.parameters, p);
  assert.ok(m.isJavaScript({ prohibitParameters: true }));
  assert.equal(p.set("ABC", "1"), p);
  p.set("AbC", "42").set("data", 'a\\b "c"');
  assert.equal(p.has("abc"), true);
  assert.deepEqual([...p.keys()], ["abc", "data"]);
  assert.deepEqual([...p.values()], ["42", 'a\\b "c"']);
  assert.equal(m.isJavaScript({ prohibitParameters: true }), false);
  const seen = [];
  p.forEach(function (v, k, self) {
    assert.equal(this, seen);
    assert.equal(self, p);
    seen.push([k, v]);
  }, seen);
  assert.deepEqual([...p.entries()], seen);
  for (const key of ["", "bad param", "bad;name", "K"])
    assert.throws(() => p.set(key, "b"));
  for (const value of ["\n", "\u0000", "\u007f", "λ"])
    assert.throws(() => p.set("x", value));
  assert.equal(p.delete("abc"), true);
  assert.equal(p.delete("ABC"), false);
  p.clear();
  assert.equal(String(m), "text/javascript");
});
test("long trailing whitespace and malformed parameters", () => {
  const m = new M(
    "image/svg+xml;" + "bad;".repeat(25000) + 'x="a' + " ".repeat(80000) + '"',
  );
  assert.equal(m.parameters.get("X").length, 80001);
  assert.ok(m.isXML());
  assert.equal(
    new M("text/plain;a=ok" + " ".repeat(100000) + ";b=z").parameters.get("a"),
    "ok",
  );
});
