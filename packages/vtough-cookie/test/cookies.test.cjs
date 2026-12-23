"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { CookieJar, Cookie } = require("vtough-cookie");
const app = "https://app.example.org/groups/one";
test("path order, sibling hosts and replacement", () => {
  const j = new CookieJar();
  j.setCookieSync("x=root; Path=/; Domain=.example.org", app);
  j.setCookieSync("x=local", app);
  j.setCookieSync("name=hello=world", app);
  j.setCookieSync("x=correct", app);
  assert.equal(
    j.getCookieStringSync(app),
    "x=correct; name=hello=world; x=root",
  );
  assert.equal(
    j.getCookieStringSync("https://other.example.org/groups/one"),
    "x=root",
  );
  assert.equal(
    j.getCookieStringSync(app.replace("groups", "groups2")),
    "x=root",
  );
  assert.equal(j.getCookieStringSync("https://notexample.org/"), "");
});
test("HTTP and document access, secure prefixes and private suffixes", () => {
  const j = new CookieJar();
  j.setCookieSync("x=only; HttpOnly", app);
  assert.equal(j.getCookieStringSync(app, { http: false }), "");
  assert.throws(() => j.setCookieSync("x=replace", app, { http: false }));
  assert.equal(j.setCookieSync("__Host-a=1; Secure", app), undefined);
  assert.equal(j.setCookieSync("__Host-a=2; Secure; Path=/", app).value, "2");
  assert.equal(j.setCookieSync("__Secure-a=3", app), undefined);
  for (const host of ["co.uk", "github.io", "org"])
    assert.throws(
      () =>
        j.setCookieSync("n=v; Domain=" + host, "https://site." + host + "/"),
      /public suffix/,
    );
  assert.throws(() => j.setCookieSync("z=1; Secure", "http://example.org"));
  assert.throws(() => j.setCookieSync("z=1; Domain=other.org", app));
  assert.equal(
    j.setCookieSync("z=1; Domain=..example.org", app, { ignoreError: true }),
    undefined,
  );
  assert.equal(j.getCookieStringSync(app), "x=only; __Host-a=2");
});
test("max age starts on replacement, reads never extend it", () => {
  const j = new CookieJar();
  const at = (s) => ({ now: new Date(s * 1000) });
  j.setCookieSync("x=old; Max-Age=10", app, at(1));
  j.setCookieSync("x=new; Max-Age=10", app, at(9));
  assert.equal(j.getCookieStringSync(app, at(18)), "x=new");
  assert.equal(j.getCookieStringSync(app, at(19)), "");
  j.setCookieSync("x=b", app);
  j.setCookieSync("x=; Max-Age=0", app);
  assert.equal(j.getCookieStringSync(app), "");
});
test("snapshot round trips, isolated clones and transactional store restore", async () => {
  const j = new (await import("vtough-cookie")).CookieJar(null, {
    looseMode: true,
  });
  j.setCookieSync("pending", app);
  j.setCookieSync("x=5; SameSite=Strict", app);
  const copy = CookieJar.fromJSON(JSON.stringify(j));
  assert.equal(copy.getCookieStringSync(app), "pending; x=5");
  assert.equal(
    copy.getCookieStringSync(app, { sameSiteContext: "lax" }),
    "pending",
  );
  assert.throws(() => CookieJar.deserializeSync({ cookies: [{}] }, copy.store));
  j.removeAllCookiesSync();
  assert.equal(copy.getCookiesSync(app).length, 2);
  CookieJar.deserializeSync(j.serializeSync(), copy.store);
  assert.equal(copy.getCookiesSync(app).length, 0);
});
test("malformed input, empty values and URL objects", () => {
  assert.equal(Cookie.parse("no pair"), undefined);
  assert.equal(Cookie.parse("a=1\r\nb=2"), undefined);
  const jar = new CookieJar();
  jar.setCookieSync("empty=", new URL(app));
  assert.equal(jar.getCookieStringSync(app), "empty=");
});
