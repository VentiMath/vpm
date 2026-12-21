"use strict";
const assert = require("node:assert/strict");
const { build } = require("./build.cjs");
const names = require("./names.cjs");
const mode = process.env.NODE_ENV || "production";
const renderers = ["app", "current", "vpm"].map(
  (line) => require(build(line, false, mode)).render,
);
function surface(html) {
  const svg = html.match(/<svg ([^>]+)>/)[1];
  const attrs = Object.fromEntries(
    Array.from(svg.matchAll(/([\w:-]+)="([^"]*)"/g), ([, name, value]) => [
      name,
      value,
    ]),
  );
  attrs.class = attrs.class
    .split(" ")
    .filter((c) => !c.startsWith("css-"))
    .sort();
  attrs.title = html.match(/<title>(.*?)<\/title>/)?.[1];
  return attrs;
}
const cases = [
  {},
  { className: "nav", fontSize: "small", color: "primary" },
  { fontSize: "inherit", htmlColor: "#067", titleAccess: "A & B <C>" },
  {
    fontSize: "large",
    color: "disabled",
    "data-testid": "caller",
    sx: { mr: 1 },
  },
  { viewBox: "1 1 22 22", "data-testid": undefined, "aria-label": "Next" },
];
for (const name of names) {
  for (const props of cases) {
    const [app, current, ours] = renderers.map((render) =>
      surface(render([name], props)),
    );
    assert.deepEqual(ours, app, name + " app");
    assert.deepEqual(ours, current, name + " current");
    assert.equal(
      ours["data-testid"],
      "data-testid" in props
        ? props["data-testid"]
        : mode === "production"
          ? undefined
          : name + "Icon",
    );
    assert.equal(ours.role, props.titleAccess ? "img" : undefined);
    assert.equal(ours["aria-hidden"], props.titleAccess ? undefined : "true");
    if (props.titleAccess) assert.equal(ours.title, "A &amp; B &lt;C&gt;");
  }
}
console.log(
  names.length * cases.length,
  mode,
  "icon attribute and title checks match both controls",
);
