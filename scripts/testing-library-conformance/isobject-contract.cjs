"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("isobject"),
  v = require(directory("visobject"));
const fixtures = [
  undefined,
  null,
  Symbol(),
  false,
  true,
  0,
  1n,
  42,
  "",
  NaN,
  () => {},
  [],
  [1],
  new Int8Array(2),
  new Map(),
  new Date(),
  new Set(),
  /x/,
  new (class {})(),
  Object.create(null),
  {},
  Object.freeze({}),
  { constructor: 0 },
  { [Symbol.toStringTag]: "Array" },
];
for (const x of fixtures) a.equal(v(x), ref(x));
const caller = get.resolve("is-plain-object"),
  key = require("node:module").createRequire(caller).resolve("isobject");
a.equal(key, get.resolve("isobject"));
function observe(api) {
  delete require.cache[caller];
  require.cache[key].exports = api;
  const plain = get("is-plain-object");
  return fixtures.map((x) => plain(x));
}
let calls = 0;
a.deepEqual(
  observe((x) => {
    calls++;
    return v(x);
  }),
  observe(ref),
);
a.ok(calls > 0);
