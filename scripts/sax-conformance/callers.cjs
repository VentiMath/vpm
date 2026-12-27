"use strict";
const assert = require("node:assert/strict");
const {
  candidate,
  callers,
  xmlResult,
  sdkResult,
  pinned,
  current,
  old,
} = require("./fixture.cjs");
const { manifest, plugin, sdk, ordered, configs } = require("./samples.cjs");
const v = candidate("vsax");
const ours = callers(v);
let xml = 0,
  sdkCount = 0,
  events = 0;
for (const reference of [callers(), callers(current)]) {
  for (const text of configs)
    for (const options of [
      {},
      ordered,
      { explicitChildren: true, trim: true },
      { xmlns: true },
    ]) {
      assert.deepEqual(
        xmlResult(ours.xml2js, text, options),
        xmlResult(reference.xml2js, text, options),
      );
      xml++;
    }
  for (let level = 21; level <= 39; level++) {
    const source = sdk(level);
    const result = sdkResult(ours.elementtree, source);
    assert.deepEqual(result, [
      "platforms;android-" + level,
      "SDK " + level + " & tools",
      String(level),
      "1",
      "2",
      "0",
    ]);
    assert.deepEqual(result, sdkResult(reference.elementtree, source));
    sdkCount++;
  }
}
console.log(xml, "xml2js and", sdkCount, "Android SDK projections passed");
function collect(api, text, width, xmlns) {
  const parser = api.parser(true, { xmlns });
  const trace = [];
  for (const name of [
    "opentag",
    "closetag",
    "text",
    "cdata",
    "comment",
    "doctype",
    "processinginstruction",
    "opennamespace",
    "closenamespace",
    "attribute",
    "end",
  ]) {
    parser["on" + name] = (item) => {
      if (name === "opentag")
        item = [
          item.name,
          item.isSelfClosing,
          item.attributes,
          item.uri,
          item.local,
        ];
      trace.push([name, item]);
    };
  }
  for (let i = 0; i < text.length; i += width)
    parser.write(text.slice(i, i + width));
  parser.close();
  return trace;
}
for (const text of [manifest, plugin, sdk(35), ...configs.slice(2, 9)]) {
  for (const width of [1, 4, 17, 2000])
    for (const api of [pinned, old, current]) {
      for (const xmlns of [false, true]) {
        assert.deepEqual(
          collect(v, text, width, xmlns),
          collect(api, text, width, xmlns),
        );
        events++;
      }
    }
}
console.log(events, "incremental SAX event traces passed");
const bad = '<item id="a" id="b"/>';
for (const api of [old, pinned]) {
  let attributes;
  const p = api.parser(true);
  p.onopentag = (t) => {
    attributes = t.attributes;
  };
  p.write(bad).close();
  assert.deepEqual(attributes, { id: "a" });
}
for (const api of [current, v]) {
  let error;
  const p = api.parser(true);
  p.onerror = (e) => {
    error = e;
    p.resume();
  };
  p.write(bad).close();
  assert.match(error.message, /duplicate/i);
}
for (const invalid of [bad, "<a></x>", "<r>&unknown;</r>"]) {
  assert.throws(() => xmlResult(ours.xml2js, invalid, {}));
  assert.throws(() => ours.elementtree.parse(invalid));
}
(async () => {
  const result = await ours.xml2js.parseStringPromise(manifest, {
    async: true,
    chunkSize: 7,
  });
  assert.deepEqual(result, xmlResult(callers().xml2js, manifest, {}));
  console.log("chunked Promise, duplicate attribute and failure checks passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
