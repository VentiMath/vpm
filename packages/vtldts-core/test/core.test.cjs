"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  api = require("vtldts-core");
const probe = (value, flag = 5, out = api.getEmptyResult()) =>
  api.parseImpl(value, flag, api.fastPathLookup, undefined, out);
test("record reuse across failed, shorter and IP results", () => {
  const result = probe("https://Member.Example.org:8080/a?key=x");
  assert.deepEqual(
    [
      result.hostname,
      result.domain,
      result.subdomain,
      result.domainWithoutSuffix,
    ],
    ["member.example.org", "example.org", "member", "example"],
  );
  for (const text of [
    "a..org",
    "ex ample.org",
    "-test.org",
    "test-.org",
    "a".repeat(64) + ".org",
    "a.1.2.3",
    "a。org#.com",
  ]) {
    assert.equal(probe(text, 5, result), result);
    assert.equal(result.domain, null);
  }
  assert.equal(probe("[::1]:444", 5, result).isIp, true);
  assert.equal(result.publicSuffix, null);
  assert.equal(probe("example.com", 3, result).subdomain, null);
  api.resetResult(result);
  assert.deepEqual(result, api.getEmptyResult());
});
test("never decides a common suffix without checking the lookup mode", () => {
  const state = api.getEmptyResult();
  for (const options of [
    { allowPrivateDomains: true },
    { allowIcannDomains: false },
  ]) {
    assert.equal(
      api.fastPathLookup("a.example.com", api.setDefaults(options), state),
      false,
    );
  }
  assert.deepEqual(state, api.getEmptyResult());
});
test("a multi-label suffix is an exact label boundary", () => {
  const lookup = (_h, _o, r) => {
    r.publicSuffix = "co.uk";
  };
  const parse = (s) =>
    api.parseImpl(s, 5, lookup, undefined, api.getEmptyResult());
  assert.equal(parse("co.uk").domain, null);
  assert.equal(parse("site.xco.uk").domain, null);
  assert.equal(parse("cdn.site.co.uk").domain, "site.co.uk");
});
test("addresses skip suffix lookup, including compact numeric hosts", async () => {
  const { parseImpl, getEmptyResult } = await import("vtldts-core");
  for (const address of [
    "127.0.0.1",
    "https://[::1]:9000/",
    "127.1",
    "0x7f000001",
    "2130706433",
  ]) {
    assert.equal(
      parseImpl(
        address,
        5,
        () => assert.fail("IP lookup"),
        undefined,
        getEmptyResult(),
      ).isIp,
      true,
    );
  }
});
