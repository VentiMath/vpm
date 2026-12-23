"use strict";
const { directory } = require("./caller.cjs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const folder = directory("vtldts"),
  candidate = require(folder),
  rules = require(path.join(folder, "rules.json"));
const ref = require("tldts");
const app = require("node:module").createRequire(
  __dirname + "/domain-app/package.json",
)("tldts");
const privateOptions = { allowIcannDomains: true, allowPrivateDomains: true };
const changed =
  "amp.pr apps.arraylake.app clusterz.app co.cv furry.biz gitmoap.page hostilo.page kleap.io louped.dev louped.page merka.space meticulous-preview.app miovisionusercontent.com ndjp.net nl0.net onmajoriso.com onstacks.site phronsandbox.com pride.moe runkeg.dev simularbox.app tz.kg".split(
    " ",
  );
let count = 0,
  additional = 0;
const observed = new Set();
for (const rule of [...rules.icann, ...rules.private]) {
  const root = rule.replace(/^!/, "").replace(/^\*\./, "wild.");
  for (const name of [root, "note." + root, "one.two." + root])
    for (const allowPrivateDomains of [false, true]) {
      const opts = { allowPrivateDomains };
      const expected = ref.parse(name, opts),
        actual = candidate.parse(name, opts);
      if (allowPrivateDomains && changed.includes(rule)) {
        // These rules are in the December snapshot. Check both interpretations
        // explicitly, including which tenant owns each name.
        assert.equal(expected.isPrivate, false);
        assert.equal(expected.publicSuffix, ref.getPublicSuffix(name));
        assert.equal(actual.isPrivate, true);
        assert.equal(actual.isIcann, false);
        assert.equal(actual.publicSuffix, root);
        assert.equal(
          actual.domain,
          name === root ? null : name === "note." + root ? name : "two." + root,
        );
        assert.equal(
          actual.subdomain,
          name === root ? null : name === "note." + root ? "" : "one",
        );
        assert.equal(
          actual.domainWithoutSuffix,
          name === root ? null : name === "note." + root ? "note" : "two",
        );
        observed.add(rule);
        additional++;
      } else {
        assert.deepEqual(actual, expected, name);
        count++;
      }
    }
}
assert.deepEqual([...observed].sort(), changed);
assert.equal(additional, 66);
let spellings = 0;
for (const [key, names] of Object.entries(rules.aliases)) {
  const expected = ref.getPublicSuffix("app.test." + key, privateOptions);
  for (const name of names) {
    const actual = candidate.getPublicSuffix(
      "app.test." + name,
      privateOptions,
    );
    assert.equal(require("node:url").domainToASCII(actual), expected, name);
    spellings++;
  }
}
assert.equal(spellings, 527);
let stable = 0;
for (const hostname of [
  "example.org",
  "host.example.org",
  "example.co.uk",
  "a.b.co.uk",
  "c.www.ck",
  "y.github.io",
  "example.appspot.com",
  "localhost",
  "127.0.0.1",
  "[::1]",
  "a.example.test",
  "bad..com",
  "例子.中国",
  "xn--fsqu00a.xn--fiqs8s",
  "a.city.kawasaki.jp",
])
  for (const host of [hostname, "https://" + hostname + ":443/notes"])
    for (const options of [undefined, privateOptions]) {
      for (const k of [
        "getDomain",
        "getDomainWithoutSuffix",
        "getHostname",
        "getPublicSuffix",
        "getSubdomain",
      ]) {
        for (const baseline of [app, ref]) {
          assert.equal(
            candidate[k](host, options),
            baseline[k](host, options),
            host + " " + k,
          );
          stable++;
        }
      }
      assert.equal(
        candidate.getFullDomain(host, options),
        ref.getFullDomain(host, options),
      );
    }
let hits = 0;
require.cache[require.resolve("tldts")].exports = {
  ...candidate,
  getDomain(host, options) {
    hits++;
    assert.equal(options.allowPrivateDomains, true);
    return candidate.getDomain(host, options);
  },
};
const { JSDOM, CookieJar } = require("jsdom");
const jar = new CookieJar();
const root = "https://school.example.org/notes";
const { window } = new JSDOM("", { cookieJar: jar, url: root });
try {
  window.document.cookie = "response=demo; path=/; SameSite=Lax";
  assert.equal(window.document.cookie, "response=demo");
  assert.equal(jar.getCookieStringSync("https://club.example.org/"), "");
  window.document.cookie = "shared=sample; domain=example.org; path=/";
  assert.equal(
    jar.getCookieStringSync("https://club.example.org/"),
    "shared=sample",
  );
  for (const suffix of ["github.io", "co.uk", "org", "amp.pr"]) {
    assert.throws(
      () =>
        jar.setCookieSync(
          "shared=sample; Domain=" + suffix,
          "https://app." + suffix,
        ),
      /public suffix/i,
    );
  }
  assert.ok(hits > 0);
} finally {
  window.close();
}
console.log(
  count,
  "snapshot matches,",
  additional,
  "explicit differences,",
  stable,
  "field comparisons and",
  hits,
  "jsdom cookie lookups",
);
