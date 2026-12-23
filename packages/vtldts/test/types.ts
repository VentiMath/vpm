import tld = require("vtldts");
const domain: string | null = tld.getDomain("b.a.example.org", {
  allowPrivateDomains: true,
});
const priv: boolean | null = tld.parse("a.github.io").isPrivate;
// @ts-expect-error a host must be a string
tld.getDomain(123);
