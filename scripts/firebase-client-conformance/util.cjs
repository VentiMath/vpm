"use strict";
const assert = require("node:assert/strict");
const api = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-util",
);
const controls = [require("@firebase/util"), require("util-current")];
const makeResult = (u, t, i) => {
  const bytes = u.stringToByteArray(t);
  const v = u.base64Encode(t),
    q = u.querystring({ v: t, n: i, items: ["x", "y"] }),
    token = u.createMockUserToken({ sub: "test" + i, iat: i }, "demo");
  const checksum = new u.Sha1();
  checksum.update(bytes);
  const o = { val: [i, t, null, { m: true }], name: "a" };
  const err = new u.ErrorFactory("svc", "Service", {
    example: "invalid {$v} at {$i}",
  }).create("example", { v: t, i });
  return [
    v,
    u.base64urlEncodeWithoutPadding(t),
    u.base64Decode(v),
    u.base64.decodeStringToByteArray(v, true),
    u.base64.encodeByteArray(bytes, false),
    u.stringLength(t),
    checksum.digest(),
    q,
    u.querystringDecode(q),
    u.extractQuerystring("https://example.invalid/page?" + q + "#end"),
    u.issuedAtTime(token),
    u.decode(token),
    u.isValidFormat(token),
    u.ordinal(i),
    u.deepCopy(o),
    u.deepEqual(o, u.deepCopy(o)),
    u.deepEqual(o, { ...o, name: "b" }),
    u.map({ a: i, b: i + 1 }, (value, key) => key + value),
    err.name,
    err.code,
    err.message,
    err.customData,
    u.getModularInstance({ _delegate: t }),
    u.errorPrefix("foo", "first"),
  ];
};
const chars = [
  " ",
  "ç",
  "猫",
  "A",
  "∼",
  "π",
  "%",
  "&",
  "=",
  "\n",
  "😀",
  "0",
  "?",
  ".",
  "~",
  "\0",
  "🤷",
];
let seed = 431;
for (let i = 0; i < 512; i++) {
  let text = "";
  for (let j = 0; j < i % 81; j++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    text += chars[seed % chars.length];
  }
  const result = makeResult(api, text, i);
  for (const control of controls)
    assert.deepEqual(result, makeResult(control, text, i));
}
for (const control of controls)
  for (const key of Object.keys(control))
    assert.equal(typeof api[key], typeof control[key], key);
console.log(
  "512 generated client inputs matched both Firebase utility controls across 24 observations.",
);
