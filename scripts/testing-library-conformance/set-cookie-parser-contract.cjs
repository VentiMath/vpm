"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("set-cookie-parser"),
  v = require(directory("vset-cookie-parser"));
const fields = [
  "a=1",
  "value=a,b,c",
  "x=one==; SameSite=Strict",
  "t=1; Expires=Wed, 21 Oct 2015 07:28:00 GMT; HttpOnly",
  "x=; Max-Age=0",
  "flag=1; Partitioned; Secure",
  "foo=☁",
  "value=a;b=c",
  "flag",
];
for (const left of fields)
  for (const right of fields)
    for (const sep of [",", ", ", ",  ", ",\t"]) {
      const s = left + sep + right;
      a.deepEqual(v.splitCookiesString(s), ref.splitCookiesString(s), s);
    }
function merge(api, values) {
  const p = new Headers(),
    child = new Headers();
  for (const value of values) p.append("Set-Cookie", value);
  child.append("Set-Cookie", values[1]);
  const present = new Set(child.getSetCookie());
  for (const c of api.splitCookiesString(p.get("Set-Cookie")))
    if (!present.has(c)) child.append("Set-Cookie", c);
  return child.getSetCookie();
}
const list = [fields[3], fields[2], fields[4]];
a.deepEqual(merge(v, list), merge(ref, list));
a.deepEqual(merge(v, list), [list[1], list[0], list[2]]);
