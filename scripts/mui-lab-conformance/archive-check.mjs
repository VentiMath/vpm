import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as lab from "vmui-lab";
const require = createRequire(import.meta.url);
const meta = require("vmui-lab/package.json");
assert.equal(meta.name, "vmui-lab");
assert.equal(Object.keys(meta.exports).length, 10);
for (const sub of Object.keys(meta.exports)) {
  if (sub === "." || sub === "./package.json") continue;
  const name = sub.slice(2),
    spec = "vmui-lab/" + name;
  const mod = await import(spec);
  assert.equal(lab[name], mod.default);
  assert.equal(require(spec).default, mod.default);
  assert.equal(require("vmui-lab")[name], mod.default);
  assert.equal(
    mod["get" + name + "UtilityClass"]("root"),
    "Mui" + name + "-root",
  );
}
const html = renderToString(
  h(
    lab.Masonry,
    { columns: { xs: 1, md: 3 }, spacing: 2 },
    h(
      lab.Timeline,
      null,
      h(
        lab.TimelineItem,
        null,
        h(
          lab.TimelineSeparator,
          null,
          h(lab.TimelineDot, { color: "primary" }),
        ),
        h(lab.TimelineContent, null, "Activity"),
      ),
    ),
  ),
);
assert.match(html, /MuiMasonry-root/);
assert.match(html, /MuiTimelineDot-filledPrimary/);
assert.match(html, /Activity/);
console.log(
  "Packed Lab barrel, eight subpaths, class utilities and server render passed",
);
