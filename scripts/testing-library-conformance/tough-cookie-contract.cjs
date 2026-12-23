"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const latest = require("tough-cookie"),
  app = require("node:module").createRequire(
    __dirname + "/domain-app/package.json",
  )("tough-cookie");
const api = require(directory("vtough-cookie"));
const site = "https://app.example.org/groups/current";
let comparisons = 0;
const variants = [
  "",
  "; HttpOnly",
  "; Secure",
  "; SameSite=Lax",
  "; Path=/",
  "; Path=/groups",
  "; Domain=example.org",
  "; Max-Age=0",
  "; Domain=org",
  "; Domain=other.org",
  "; Domain=.example.org; Path=/; Secure",
  "; Path=/group",
  "; Expires=Sun, 06 Nov 1994 08:49:37 GMT",
];
const urls = [
  site,
  site + "/a",
  site.replace("groups", "groupstwo"),
  site.replace("app.", "cdn."),
  site.replace("https:", "http:"),
  "https://unrelated.org/",
];
for (const reference of [latest, app]) {
  for (const attr of variants)
    for (const http of [false, true]) {
      const jars = [api, reference].map(
        (lib) => new lib.CookieJar(null, { looseMode: true }),
      );
      for (const action of [
        "a=one; Path=/",
        "b=2" + attr,
        "b=3" + attr,
        "a=; Path=/; Max-Age=0",
      ]) {
        const apply = (jar) =>
          jar
            .setCookieSync(action, site, { http, ignoreError: true })
            ?.cookieString();
        assert.equal(apply(jars[0]), apply(jars[1]), action);
        for (const url of urls)
          for (const http of [false, true]) {
            const expected = jars[1].getCookieStringSync(url, { http });
            assert.equal(
              jars[0].getCookieStringSync(url, { http }),
              expected,
              action + " @ " + url,
            );
            comparisons++;
          }
      }
    }
  const j = new reference.CookieJar(null, { looseMode: true });
  j.setCookieSync("a=2; Secure; SameSite=Lax; Path=/", site);
  j.setCookieSync("b=3; HttpOnly", site);
  const snap = JSON.stringify(j);
  const ours = api.CookieJar.fromJSON(snap);
  for (const http of [true, false]) {
    const original = j.getCookieStringSync(site, { http });
    assert.equal(ours.getCookieStringSync(site, { http }), original);
    assert.equal(
      reference.CookieJar.fromJSON(JSON.stringify(ours)).getCookieStringSync(
        site,
        { http },
      ),
      original,
    );
  }
}
for (const lib of [latest, api])
  assert.throws(() =>
    new lib.CookieJar().setCookieSync("a=b; Secure", "http://example.org"),
  );
assert.ok(
  new app.CookieJar().setCookieSync("a=b; Secure", "http://example.org"),
);
require.cache[require.resolve("tough-cookie")].exports = api;
const { JSDOM, CookieJar } = require("jsdom");
const jar = new CookieJar();
assert.ok(jar instanceof api.CookieJar);
const { window: w } = new JSDOM("", { url: site, cookieJar: jar });
const d = w.document;
try {
  d.cookie = "response=sample; Path=/; SameSite=Lax";
  d.cookie = "invalid=outside; Domain=org";
  jar.setCookieSync("server=hidden; HttpOnly; Path=/", site);
  d.cookie = "server=replacement; Path=/";
  assert.equal(d.cookie, "response=sample");
  assert.equal(jar.getCookieStringSync(site), "response=sample; server=hidden");
  d.cookie = "response=; Path=/; Max-Age=0";
  assert.equal(d.cookie, "");
} finally {
  w.close();
}
console.log(
  comparisons,
  "cookie comparisons, two-way jar snapshots and jsdom document checks passed",
);
