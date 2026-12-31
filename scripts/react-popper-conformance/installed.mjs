import assert from "node:assert/strict";
import { createRequire } from "node:module";
import React from "react";
import { renderToString } from "react-dom/server";
import { Manager, Reference, Popper } from "vreact-popper";

const cjs = createRequire(import.meta.url)("vreact-popper");
for (const [name, entry] of Object.entries({ Manager, Reference, Popper }))
  assert.equal(cjs[name], entry);
const h = React.createElement;
for (const placement of ["bottom-start", "bottom-end", "right", "left"]) {
  for (const open of [false, true]) {
    const html = renderToString(
      h(
        Manager,
        null,
        h(Reference, null, ({ ref }) => h("div", { ref }, "Contests")),
        h(
          Popper,
          { placement },
          ({ ref, style, placement }) =>
            open &&
            h("div", { ref, style, "data-placement": placement }, "Paper"),
        ),
      ),
    );
    assert.equal(
      html,
      "<div>Contests</div>" +
        (open
          ? '<div style="position:absolute;left:0;top:0" data-placement="' +
            placement +
            '">Paper</div>'
          : ""),
    );
  }
}
console.log(
  "ESM and CJS share the installed wrapper. All eight menu renders passed.",
);
