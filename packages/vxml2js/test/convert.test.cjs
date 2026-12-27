"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Parser, Builder, parseString, parseStringPromise } = require("vxml2js");
test("both module formats expose the callback, Promise and builder entry points", async () => {
  const esm = await import("vxml2js");
  assert.equal(esm.Builder, Builder);
  assert.equal(esm.default.Parser, Parser);
  let result;
  parseString(
    '<manifest package="abc"><name>A&amp;B</name><name><![CDATA[ <C> ]]></name></manifest>',
    (err, value) => {
      assert.ifError(err);
      result = value;
    },
  );
  assert.deepEqual(result, {
    manifest: { $: { package: "abc" }, name: ["A&B", " <C> "] },
  });
  assert.deepEqual(
    await parseStringPromise(
      new TextEncoder().encode(new Builder().buildObject(result)),
    ),
    result,
  );
});
test("plist siblings remain ordered and named children exclude #name", async () => {
  const input =
    "<dict><key> One </key><true/><key>Two</key><string> OK </string></dict>";
  const obj = await parseStringPromise(input, {
    explicitChildren: true,
    preserveChildrenOrder: true,
    trim: true,
  });
  assert.deepEqual(
    obj.dict.$$.map((n) => [n["#name"], n._]),
    [
      ["key", "One"],
      ["true", undefined],
      ["key", "Two"],
      ["string", "OK"],
    ],
  );
  assert.deepEqual(obj.dict.key, ["One", "Two"]);
  assert.deepEqual(obj.dict.true, [{}]);
});
test("explicit children group the Android attributes and text correctly", async () => {
  const parser = new Parser({ explicitChildren: true, trim: true });
  assert.deepEqual(
    await parser.parseStringPromise(
      '<permission android:name="Example"> ok <flag/></permission>',
    ),
    {
      permission: {
        $: { "android:name": "Example" },
        _: "ok",
        $$: { flag: [""] },
      },
    },
  );
  assert.deepEqual(await parser.parseStringPromise("   "), null);
});
test("deliver a single error instead of partial data or a second callback", async () => {
  const reader = new Parser();
  for (const input of ["<r/><x/>", "<r/>tail", '<r a="x" a="y"/>', "<r>"]) {
    let calls = 0;
    reader.parseString(input, (err, value) => {
      calls++;
      assert.ok(err);
      assert.equal(value, undefined);
    });
    assert.equal(calls, 1);
    await assert.rejects(reader.parseStringPromise(input));
  }
  assert.deepEqual(await reader.parseStringPromise("<r/>"), { r: "" });
  const failure = new Error("consumer");
  assert.throws(
    () =>
      reader.parseString("<r/>", () => {
        throw failure;
      }),
    (e) => e === failure,
  );
});
test("dictionary names stay local and repeated entries retain their values", async () => {
  const obj = await parseStringPromise(
    "<r><constructor>ok</constructor><__proto__>text</__proto__><repeat>1</repeat><repeat>2</repeat></r>",
    { explicitArray: false },
  );
  assert.deepEqual(obj.r, {
    constructor: "ok",
    ["__proto__"]: "text",
    repeat: ["1", "2"],
  });
  assert.equal(Object.getPrototypeOf(obj.r), Object.prototype);
});
test("concurrent async reads do not share state across chunk boundaries", async () => {
  const reader = new Parser({ async: true, chunkSize: 1 });
  const docs = await Promise.all(
    ["<a>🌈</a>", "<b>&amp;</b>"].map((t) => reader.parseStringPromise(t)),
  );
  assert.deepEqual(docs, [{ a: "🌈" }, { b: "&" }]);
  assert.throws(() => new Parser({ async: true, chunkSize: 0 }), RangeError);
});
test("headless repeated plugin entries, CDATA and deep trees", async () => {
  const builder = new Builder({
    rootName: "config-file",
    headless: true,
    cdata: true,
    renderOpts: { pretty: false },
  });
  const value = { item: [{ $: { id: "a&b" }, _: "<x>]]>a]]>b" }, "c"] };
  const xml = builder.buildObject(value);
  assert.ok(xml.startsWith('<config-file><item id="a&amp;b">'));
  assert.deepEqual((await parseStringPromise(xml))["config-file"], value);
  const cycle = {};
  cycle.item = cycle;
  assert.throws(() => builder.buildObject(cycle), /Circular/);
  let deep = "end";
  for (let i = 0; i < 4000; i++) deep = { n: deep };
  let parsed = (await parseStringPromise(builder.buildObject(deep)))[
    "config-file"
  ];
  for (let i = 0; i < 4000; i++) parsed = parsed.n[0];
  assert.equal(parsed, "end");
});
