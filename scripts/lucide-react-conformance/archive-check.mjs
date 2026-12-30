import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import * as icons from "vlucide-react";
import names from "./names.cjs";
const require = createRequire(import.meta.url);
const common = require("vlucide-react");
assert.deepEqual(Object.keys(common).sort(), Object.keys(icons).sort());
for (const name of names) {
  const component = icons[name];
  assert.equal(component, common[name]);
  assert.ok(component);
  assert.equal(component, icons[component.displayName]);
  assert.equal(component, icons[component.displayName + "Icon"]);
  assert.match(render(h(component, { size: 16 })), /<svg .*width="16"/);
}
assert.equal(new Set(Object.values(icons)).size, 94);
console.log(
  "All application names, CommonJS and ESM identity, aliases and SSR passed.",
);
