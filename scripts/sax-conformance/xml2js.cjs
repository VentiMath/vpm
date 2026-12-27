"use strict";
const assert = require("node:assert/strict");
const ref = require("xml2js");
const { candidate, xmlResult } = require("./fixture.cjs");
const { configs, manifest, ordered, sdk, plugin } = require("./samples.cjs");
const api = candidate("vxml2js");
const docs = [
  ...configs,
  sdk(34),
  "<r>one<b>10</b>two<b>12</b><empty/></r>",
  "<r><b> </b><b>  hi  </b><n a='x'/></r>",
  "<a>\n<!--skip--><b>x &amp; y</b><![CDATA[ one ]]></a>",
  "<plist><dict><key>name</key><string>x</string><key>enable</key><true/></dict></plist>",
];
const modes = [
  {},
  ordered,
  { explicitChildren: true, trim: true },
  { xmlns: true },
  { explicitArray: false, explicitRoot: false },
  { trim: true, ignoreAttrs: true },
  { explicitCharkey: true, emptyTag: null },
  { normalize: true },
];
let reads = 0,
  writes = 0;
for (const text of docs) {
  for (const mode of modes) {
    const actual = xmlResult(api, text, mode),
      expected = xmlResult(ref, text, mode);
    assert.deepEqual(actual, expected);
    if (mode === ordered)
      assert.equal(JSON.stringify(actual), JSON.stringify(expected));
    reads++;
  }
}
const objects = [
  ...docs.map((text) => xmlResult(ref, text, {})),
  {
    feature: [
      {
        $: { name: "Camera" },
        param: [{ $: { name: "ios-package", value: "Example.Camera" } }],
      },
    ],
  },
  {
    $: { name: "Notes", id: "123" },
    description: "a < b & c",
    flag: true,
    count: 12,
  },
  { entry: [null, "a", false, 32] },
  {},
  { description: { _: "a&b]]>c", $: { "xml:lang": "en" } } },
];
for (const rootName of ["deleteme", "config-file", "feature"]) {
  for (const style of [
    { headless: true },
    { headless: true, cdata: true },
    { headless: true, renderOpts: { pretty: false } },
    { renderOpts: { pretty: true, indent: "\t", newline: "\r\n" } },
  ]) {
    const opts = { rootName, explicitRoot: false, ...style };
    const control = new ref.Builder(opts),
      subject = new api.Builder(opts);
    for (const record of objects) {
      assert.equal(subject.buildObject(record), control.buildObject(record));
      writes++;
    }
  }
}
for (const text of docs) {
  const model = xmlResult(ref, text, {});
  assert.equal(
    new api.Builder().buildObject(model),
    new ref.Builder().buildObject(model),
  );
  writes++;
}
console.log(
  reads,
  "Capacitor object comparisons,",
  writes,
  "XML writes matched",
);
for (const invalid of [
  "<root/>tail",
  "<root/><second/>",
  '<root x="a" x="b"/>',
]) {
  const original = xmlResult(ref, invalid, {});
  assert.ok(Object.hasOwn(original, "root"));
  assert.throws(() => xmlResult(api, invalid, {}));
}
const special = "<r><constructor>x</constructor><__proto__>y</__proto__></r>";
assert.equal(xmlResult(ref, special, {}).r.constructor.length, 2);
assert.deepEqual(xmlResult(api, special, {}).r, {
  constructor: ["x"],
  ["__proto__"]: ["y"],
});
(async () => {
  for (const text of [manifest, plugin, ...docs]) {
    assert.deepEqual(
      await api.parseStringPromise(text),
      await ref.parseStringPromise(text),
    );
  }
  const reader = new api.Parser({ async: true, chunkSize: 3, ...ordered });
  for (const text of [manifest, plugin]) {
    assert.deepEqual(
      await reader.parseStringPromise(text),
      await ref.parseStringPromise(text, ordered),
    );
  }
  console.log(
    docs.length + 4,
    "Promise reads matched, partial-document and name regressions covered",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
