import api = require("vmagic-string");
const s: api.MagicString = new api.default("a{}").replaceAll("a", "b");
const map: api.SourceMap = s.generateMap({
  hires: "boundary",
  source: "original",
});
const uri: string = map.toUrl();
// @ts-expect-error this scope accepts literal searches
s.replaceAll(/a/g, "b");
