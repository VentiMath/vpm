import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const require = createRequire(import.meta.url);
const direct = require("vmui-icons-material/ChevronLeft");
assert.equal(direct.default.displayName, "ChevronLeftIcon");
assert.equal(require.cache[require.resolve("vmui-icons-material")], undefined);
assert.equal(
  require.cache[require.resolve("vmui-icons-material/Share")],
  undefined,
);
const icons = await import("vmui-icons-material");
const cjs = require("vmui-icons-material");
const apple = (await import("vmui-icons-material/Apple")).default;
assert.equal(icons.Apple, apple);
const logo = renderToStaticMarkup(
  createElement(apple, { "aria-hidden": true }),
);
assert.match(logo, /aria-hidden="true"/);
assert.doesNotMatch(logo, /<title/);
assert.equal(Object.keys(icons).length, 31);
for (const [name, Icon] of Object.entries(icons)) {
  const spec = "vmui-icons-material/" + name;
  assert.equal(Icon, (await import(spec)).default);
  assert.equal(Icon, require(spec).default);
  assert.equal(Icon, cjs[name]);
  assert.equal(Icon.muiName, "SvgIcon");
  const html = renderToStaticMarkup(createElement(Icon, { titleAccess: name }));
  assert.ok(html.includes("<title>" + name + "</title>"));
  assert.ok(html.includes('fill-rule="evenodd"'));
}
assert.throws(() => require("vmui-icons-material/UnknownIcon"), {
  code: process.versions.bun
    ? "MODULE_NOT_FOUND"
    : "ERR_PACKAGE_PATH_NOT_EXPORTED",
});
console.log(
  "Installed CJS/ESM identity, titles and SSR passed for",
  Object.keys(icons).length,
  "icons",
);
