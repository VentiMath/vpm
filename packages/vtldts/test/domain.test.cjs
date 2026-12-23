"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  api = require("vtldts");
const combined = { allowPrivateDomains: true };
test("ICANN suffix, registrable label, subdomains and origins", async () => {
  const esm = await import("vtldts");
  const value = "https://Notes.MATH.Example.CO.UK:8000/lesson";
  assert.equal(esm.getDomain(value), "example.co.uk");
  assert.equal(esm.getFullDomain(value), "notes.math.example.co.uk");
  assert.equal(api.getSubdomain(value), "notes.math");
  assert.equal(api.getPublicSuffix(value), "co.uk");
  assert.equal(api.getDomainWithoutSuffix(value), "example");
  assert.equal(api.getDomain("co.uk"), null);
  assert.equal(api.getDomain("unlisted.example"), "unlisted.example");
  assert.equal(api.getDomain("a.b.com", { allowIcannDomains: false }), "b.com");
});
test("wildcard rules and exceptions", () => {
  assert.equal(api.getDomain("a.ck"), null);
  assert.equal(api.getDomain("a.b.ck"), "a.b.ck");
  assert.equal(api.getDomain("a.www.ck"), "www.ck");
  assert.equal(api.getDomain("notes.city.kawasaki.jp"), "city.kawasaki.jp");
  assert.equal(
    api.getPublicSuffix("math.host.compute.amazonaws.com", combined),
    "host.compute.amazonaws.com",
  );
});
test("a private suffix separates tenants only when requested", () => {
  const sample = "calendar.site.github.io";
  assert.equal(api.getDomain(sample), "github.io");
  assert.equal(api.getDomain(sample, combined), "site.github.io");
  assert.equal(api.getDomain("github.io", combined), null);
  assert.equal(api.getDomain("examplegithub.io", combined), "examplegithub.io");
  assert.equal(api.parse(sample, combined).isPrivate, true);
});
test("non-ASCII labels retain spelling, IPs and malformed names have no domain", () => {
  assert.equal(api.getDomain("foo.例子.中国"), "例子.中国");
  assert.equal(
    api.getDomain("a.xn--fsqu00a.xn--fiqs8s"),
    "xn--fsqu00a.xn--fiqs8s",
  );
  for (const host of [
    "localhost",
    "127.0.0.1",
    "[::1]",
    "a..co.uk",
    "a.-site.com",
    "one.test.127",
    "",
  ])
    assert.equal(api.getDomain(host), null, host);
});
test("result records and option objects are independent across calls", () => {
  const opt = Object.freeze({
    allowPrivateDomains: true,
    allowIcannDomains: true,
  });
  const one = api.parse("a.github.io", opt);
  one.domain = null;
  assert.equal(api.parse("a.github.io", opt).domain, "a.github.io");
  assert.equal(api.parse("a.github.io").domain, "github.io");
});
