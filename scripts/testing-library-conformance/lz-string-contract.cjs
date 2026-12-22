"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/adapters/package.json",
  ),
  ref = get("lz-string"),
  v = require(directory("vlz-string"));
let state = 1;
const samples = [
  "",
  "a",
  "<p>café π 🧮</p>",
  "<svg><path /></svg>".repeat(3000),
  "a".repeat(60000),
  "\ud800x\udc00",
];
for (let len = 1; len < 600; len++) {
  let s = "";
  for (let i = 0; i < len; i++) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    s += String.fromCharCode(
      (state >>> 10) % (len % 3 === 0 ? 65536 : len % 3 === 1 ? 8 : 256),
    );
  }
  samples.push(s);
}
for (const s of samples) {
  const bytes = v.compressToEncodedURIComponent(s);
  a.equal(bytes, ref.compressToEncodedURIComponent(s));
  a.equal(ref.decompressFromEncodedURIComponent(bytes), s);
}
const file = require.resolve("@testing-library/dom/dist/screen.js"),
  key = require.resolve("lz-string");
require(key);
function run(api) {
  delete require.cache[file];
  require.cache[key].exports = api;
  const screen = require(file).screen;
  const log = console.log;
  try {
    console.log = () => {};
    return screen.logTestingPlaygroundURL({
      innerHTML: "\n  <div>π &amp; ℝ</div>\n",
    });
  } finally {
    console.log = log;
  }
}
let calls = 0;
a.equal(
  run({
    compressToEncodedURIComponent: (s) => {
      calls++;
      return v.compressToEncodedURIComponent(s);
    },
  }),
  run(ref),
);
a.equal(calls, 1);
