"use strict";
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs");
const { candidate, consumer, run } = require("./fixture.cjs");
const { records } = require("./records.cjs");
const writer = candidate("vxmlbuilder");
let count = 0;
for (const label of ["plist", "plist-current"]) {
  const ref = consumer(label);
  const test = consumer(label, {
    xmlbuilder: writer,
    "@xmldom/xmldom": candidate("vxmldom"),
  });
  for (const record of [
    ...records(),
    { empty: Buffer.alloc(0), text: "", arr: [] },
    { title: "a\r\nb\t<🍎>" },
  ]) {
    for (const style of [
      {},
      { pretty: false },
      { indent: "\t", newline: "\r\n" },
      { allowEmpty: true, headless: true },
    ]) {
      const expected = ref.build(record, { ...style });
      const output = test.build(record, { ...style });
      assert.equal(output, expected);
      assert.deepEqual(test.parse(output), ref.parse(expected));
      count++;
    }
  }
  if (label === "plist-current") {
    const input = { text: "abc\0<\u0001def" };
    assert.throws(() => test.build(input));
    assert.equal(
      test.build(input, { invalidCharReplacement: "?" }),
      ref.build(input, { invalidCharReplacement: "?" }),
    );
  }
}
console.log(count, "property-list writes and reads matched");
const file = path.join(path.dirname(require.resolve("xml2js")), "builder.js");
const source = fs.readFileSync(file, "utf8");
const Reference = run(file, source, {}).Builder,
  Subject = run(file, source, { xmlbuilder: writer }).Builder;
let plugins = 0;
for (const rootName of ["deleteme", "feature", "plugin"]) {
  for (const style of [
    { headless: true },
    { renderOpts: { pretty: false } },
    { headless: true, cdata: true },
    { doctype: { sysID: "plugin.dtd" } },
  ]) {
    const opts = { explicitRoot: false, rootName, ...style };
    const ref = new Reference(opts),
      test = new Subject(opts);
    for (const record of [
      {
        $: { name: "plugin", "xmlns:android": "urn:android" },
        param: [
          { $: { name: "android-package", value: "org.example.Plugin" } },
        ],
      },
      {
        feature: [{ $: { name: "Camera" } }, { $: { name: "Photos" } }],
        access: [{ $: { origin: "*" } }],
      },
      { name: ["A < B", "\nÅ & 語"], title: "Hello", flag: true, empty: null },
      { description: { _: "<x>\n& ]]> '", $: { "xml:lang": "en" } } },
      { $: { "android:name": "A&B\n\t\r\"'", priority: 0 }, _: "Hello!" },
      { empty: "" },
      {},
    ]) {
      assert.equal(test.buildObject(record), ref.buildObject(record));
      plugins++;
    }
  }
}
console.log(plugins, "xml2js plugin writes matched");
