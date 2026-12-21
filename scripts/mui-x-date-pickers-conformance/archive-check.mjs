import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as api from "vmui-x-date-pickers";
import { enUS } from "vdate-fns/locale/en-US";
const require = createRequire(import.meta.url);
for (const key of [
  "DateTimePicker",
  "LocalizationProvider",
  "AdapterDateFns",
]) {
  const sub = "vmui-x-date-pickers/" + key;
  assert.equal(require(sub)[key], api[key]);
  assert.equal((await import(sub))[key], api[key]);
  assert.equal(require("vmui-x-date-pickers")[key], api[key]);
}
const html = renderToString(
  h(
    api.LocalizationProvider,
    { dateAdapter: api.AdapterDateFns, adapterLocale: enUS },
    h(api.DateTimePicker, { value: new Date(2028, 1, 29, 13, 30) }),
  ),
);
assert.match(html, /02\/29\/2028 01:30 PM/);
assert.match(html, /aria-haspopup="dialog"/);
console.log("Packed picker, provider, adapter and leap day render passed");
