"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs");
const current = require(directory("vtldts-core"));
const app = require("node:module").createRequire(
    __dirname + "/domain-app/package.json",
  )("tldts-core"),
  latest = require("tldts-core");
function lookup(host, opts, out) {
  const last = host.slice(host.lastIndexOf(".") + 1);
  const suffix =
    opts.allowPrivateDomains && host.endsWith(".github.io")
      ? "github.io"
      : host.endsWith(".co.uk")
        ? "co.uk"
        : last;
  out.publicSuffix = suffix;
  out.isPrivate = suffix === "github.io";
  out.isIcann = !out.isPrivate && suffix !== "test";
}
function check(lib, value, flag, options) {
  const result = lib.getEmptyResult();
  const out = lib.parseImpl(value, flag, lookup, options, result);
  assert.equal(out, result);
  const plain = { isSpecialUse: null, ...out };
  lib.resetResult(out);
  assert.deepEqual(out, lib.getEmptyResult());
  return plain;
}
let checks = 0;
const examples = new Set([
  "",
  "127.0.0.1",
  "[::1]",
  "https://[::1]:444/",
  "localhost",
  "a..org",
  "-site.com",
  "bad host.org",
  "hello-world.org",
  "a".repeat(64) + ".org",
]);
for (const suffix of [
  "org",
  "com",
  "co.uk",
  "github.io",
  "test",
  "中国",
  "xn--fiqs8s",
])
  for (const prefix of [
    "",
    "a.",
    "Math.Site.",
    "foo-bar.",
    "é.",
    "a.b.c.d.",
    "42.",
  ]) {
    const host = prefix + suffix;
    examples.add(host);
    examples.add(host + ".");
    examples.add("https://" + host + ":443/a?q=1#b");
    examples.add("//" + host + "/notes");
  }
for (const ref of [app, latest]) {
  for (const value of examples)
    for (const flag of [0, 2, 3, 4, 5])
      for (const allowPrivateDomains of [true, false]) {
        const opts = { allowPrivateDomains, allowIcannDomains: true };
        const expected = check(ref, value, flag, opts);
        // The app version reports an empty input as a non-IP. 7.6 leaves it unset.
        if (ref === app && value === "") {
          assert.equal(expected.isIp, false);
          expected.isIp = null;
        }
        assert.deepEqual(
          check(current, value, flag, opts),
          expected,
          [value, flag, allowPrivateDomains].join(" "),
        );
        checks++;
      }
}
for (const host of ["127.1", "0x7f000001", "2130706433", "3.2.1", "1.2.3.256"])
  assert.deepEqual(
    check(current, host, 5, undefined),
    check(latest, host, 5, undefined),
  );
for (const host of [
  "a.org",
  "b.edu",
  "a.example.de",
  "c.gov",
  "d.net",
  "site.com",
  "com",
  "other.ca",
  "localhost",
  "example.io",
])
  for (const options of [
    {},
    { allowPrivateDomains: true },
    { allowIcannDomains: false },
  ]) {
    const probe = (lib) => {
      const out = lib.getEmptyResult();
      return [lib.fastPathLookup(host, lib.setDefaults(options), out), out];
    };
    assert.deepEqual(probe(current), probe(latest));
  }
console.log(
  checks,
  "core comparisons, compact IP forms and fast lookup profiles passed",
);
