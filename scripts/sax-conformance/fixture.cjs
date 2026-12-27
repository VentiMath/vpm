"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { createRequire } = require("node:module");
const { candidate, run } = require("../plist-conformance/fixture.cjs");
const et = require("elementtree");
const base = path.dirname(require.resolve("elementtree"));
const old = createRequire(require.resolve("elementtree"))("sax");
const pinned = require("sax"),
  current = require("sax-current");
function callers(sax) {
  function bind(file) {
    return run(file, fs.readFileSync(file, "utf8"), sax ? { sax } : {});
  }
  const xml2js = bind(
    path.join(path.dirname(require.resolve("xml2js")), "parser.js"),
  );
  const { XMLParser } = bind(path.join(base, "parsers/sax.js"));
  const elementtree = {
    ...et,
    parse(text) {
      return et.parse(text, new XMLParser());
    },
  };
  return { xml2js, elementtree };
}
function xmlResult(api, source, options) {
  let result,
    finished = false,
    failure;
  new api.Parser(options).parseString(source, (err, obj) => {
    failure = err;
    result = obj;
    finished = true;
  });
  if (!finished) throw Error("Synchronous XML callback missing");
  if (failure) throw failure;
  return result;
}
function sdkResult(et, text) {
  const tree = et.parse(text);
  return [
    tree.find("./localPackage").get("path"),
    ...[
      "display-name",
      "type-details/api-level",
      "revision/major",
      "revision/minor",
      "revision/micro",
    ].map((key) => tree.find("./localPackage/" + key)?.text),
  ];
}
module.exports = {
  candidate,
  callers,
  xmlResult,
  sdkResult,
  pinned,
  old,
  current,
};
