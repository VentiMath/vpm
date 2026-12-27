"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parser, SAXParser } = require("vsax");
test("strict parser identity and dynamic callbacks for multiple documents", async () => {
  const esm = await import("vsax");
  assert.equal(esm.default.parser, parser);
  assert.equal(esm.SAXParser, SAXParser);
  assert.throws(() => parser(false), TypeError);
  const p = parser(true),
    log = [];
  p.onopentag = function (t) {
    assert.equal(this, p);
    log.push(t.name);
  };
  p.onclosetag = (name) => log.push("/" + name);
  p.onend = () => log.push("end");
  p.onready = () => log.push("ready");
  assert.equal(p.write("<a/>").close(), p);
  p.onopentag = ({ name }) => log.push(name.toUpperCase());
  p.write("<b/>").write(null);
  assert.deepEqual(log, ["a", "/a", "end", "ready", "B", "/b", "end", "ready"]);
});
test("split UTF-8 input, entity references, comments and CDATA boundaries", () => {
  const reader = parser(true, { trim: true, normalize: true }),
    log = [];
  for (const key of ["text", "comment", "opencdata", "cdata", "closecdata"])
    reader["on" + key] = (s) => log.push([key, s]);
  for (const byte of Buffer.from(
    "<a>  α   β &amp; 🌟<!-- Test --><![CDATA[ <b> ]]><![CDATA[]]></a>",
  ))
    reader.write(Uint8Array.of(byte));
  reader.close();
  assert.deepEqual(log, [
    ["text", "α β & 🌟"],
    ["comment", "Test"],
    ["opencdata", undefined],
    ["cdata", " <b> "],
    ["closecdata", undefined],
    ["opencdata", undefined],
    ["closecdata", undefined],
  ]);
});
test("ordinary attribute dictionaries support elementtree's direct hasOwnProperty call", () => {
  const p = parser(true);
  let draft, tag;
  p.onopentagstart = (t) => (draft = t);
  p.onopentag = (t) => (tag = t);
  p.write('<view __proto__="data" id="field"/>').close();
  assert.equal(draft, tag);
  assert.equal(Object.getPrototypeOf(tag.attributes), Object.prototype);
  assert.equal(tag.attributes.__proto__, "data");
  assert.ok(tag.attributes.hasOwnProperty("id"));
});
test("qualified attributes resolve after declarations and inherit and restore bindings", () => {
  const trace = [],
    p = parser(true, { xmlns: true });
  p.onopennamespace = (b) => trace.push("+" + b.uri);
  p.onclosenamespace = (b) => trace.push("-" + b.uri);
  p.onopentag = (tag) =>
    trace.push([tag.name, tag.ns.p, tag.attributes["p:x"]?.uri]);
  p.write(
    '<r xmlns:p="parent"><p:item p:x="x" xmlns:p="nested"/><p:next p:x="y"/></r>',
  ).close();
  assert.deepEqual(trace, [
    "+parent",
    ["r", "parent", undefined],
    "+nested",
    ["p:item", "nested", "nested"],
    "-nested",
    ["p:next", "parent", "parent"],
    "-parent",
  ]);
});
test("resume acknowledges failure but does not complete a partial tree", () => {
  for (const xml of [
    '<a x="one" x="two"/>',
    "<r>&no;</r>",
    "<a><b></a>",
    "<a>",
  ]) {
    const p = parser(true),
      log = [];
    p.onerror = (e) => {
      assert.equal(p.error, e);
      log.push("error");
      p.resume();
    };
    p.onend = () => log.push("end");
    p.write(xml).close();
    assert.deepEqual(log, ["error"]);
    p.write("<ok/>").close();
    assert.deepEqual(log, ["error", "end"]);
  }
});
test("surface parser and consumer errors exactly once", () => {
  assert.throws(
    () => parser(true).write("<bad>&unknown;</bad>").close(),
    /entity/,
  );
  const p = parser(true),
    error = new Error("application callback");
  p.onopentag = () => {
    throw error;
  };
  p.onerror = () =>
    assert.fail("must not report application error as parser failure");
  assert.throws(
    () => p.write("<item/>"),
    (e) => e === error,
  );
});
