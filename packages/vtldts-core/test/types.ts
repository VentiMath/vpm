import c = require("vtldts-core");
const out = c.getEmptyResult();
const name: string | null = c.parseImpl(
  "a.test",
  3,
  c.fastPathLookup,
  { allowPrivateDomains: true },
  out,
).domain;
// @ts-expect-error unsupported extension
c.setDefaults({ validHosts: ["localhost"] });
