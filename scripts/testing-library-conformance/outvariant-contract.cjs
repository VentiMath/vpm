"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("outvariant"),
  v = require(directory("voutvariant"));
for (const text of [
  "unhandled request",
  "[MSW] %s %s",
  "status %d",
  "%o",
  "%j",
  "%i => %s",
  "%% %s",
])
  for (const value of [
    0,
    10.5,
    "handler",
    "3",
    false,
    null,
    undefined,
    ["x"],
    { url: "/" },
    new Error("missing"),
  ]) {
    let args = [text, value, "GET"];
    a.equal(v.format(...args), ref.format(...args));
    for (const k of ["invariant", "as"]) {
      function observe(api) {
        try {
          k === "as"
            ? api.invariant.as(TypeError, false, ...args)
            : api.invariant(false, ...args);
        } catch (e) {
          return [e.name, e.message];
        }
      }
      a.deepEqual(observe(v), observe(ref));
    }
  }
for (const api of [v, ref])
  a.equal(api.invariant(true, "already listening"), undefined);
