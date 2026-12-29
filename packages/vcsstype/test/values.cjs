"use strict";
// Ask the compiler to compare assignability for the observed property names.
// Keep the reference and the candidate explicitly separate in this test.
const fs = require("node:fs"),
  path = require("node:path");
const keys = [
  "accentColor",
  "alignItems",
  "appearance",
  "aspectRatio",
  "background",
  "backgroundBlendMode",
  "backgroundColor",
  "backgroundImage",
  "backgroundPosition",
  "backgroundSize",
  "border",
  "borderBottom",
  "borderColor",
  "borderLeft",
  "borderRadius",
  "borderTop",
  "boxShadow",
  "color",
  "cursor",
  "display",
  "flexShrink",
  "flexWrap",
  "font",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "gap",
  "gridColumn",
  "gridRow",
  "gridTemplateColumns",
  "height",
  "justifyContent",
  "left",
  "letterSpacing",
  "lineHeight",
  "margin",
  "marginBottom",
  "marginLeft",
  "marginTop",
  "maxWidth",
  "minHeight",
  "opacity",
  "outline",
  "overflow",
  "overflowX",
  "padding",
  "paddingLeft",
  "paddingTop",
  "pointerEvents",
  "position",
  "textAlign",
  "textDecoration",
  "top",
  "transform",
  "transformOrigin",
  "transition",
  "verticalAlign",
  "whiteSpace",
  "width",
  "wordBreak",
  "zIndex",
];
const probes = [
  '"nonsense"',
  '"inherit"',
  '"12px"',
  '"var(--test)"',
  '"auto"',
  '"none"',
  '"hidden"',
  '"normal"',
  '"left"',
  '"flex"',
  '"relative"',
  '"nowrap"',
  '"wrap"',
  '"center"',
  '"fixed"',
  '"grid"',
  '"red"',
  "0",
  "3",
  "false",
  "null",
  "{}",
  '["px"]',
  "undefined",
  "number",
  "string",
];
module.exports = ({ tmp, base, reference, run, tsc }) => {
  const location = path.join(tmp, "values");
  fs.mkdirSync(location);
  require("node:assert/strict").equal(new Set(keys).size, 61);
  const names = keys.flatMap((key) => probes.map((probe) => [key, probe]));
  const source = [
    'import type { Properties as A } from "control"',
    'import type { Properties as B } from "candidate"',
    "type Allowed<T,K extends keyof T,V> = [V] extends [T[K]] ? true : false",
    "type Old=A<string|number>;type Own=B<string|number>",
    ...names.map(
      ([key, value], i) =>
        "const v" +
        i +
        ':Allowed<Old,"' +
        key +
        '",' +
        value +
        '> = null! as Allowed<Own,"' +
        key +
        '",' +
        value +
        ">;",
    ),
  ].join("\n");
  fs.writeFileSync(path.join(location, "checks.mts"), source);
  fs.writeFileSync(
    path.join(location, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ESNext",
        lib: ["ESNext"],
        module: "NodeNext",
        types: [],
        noEmit: true,
        strict: true,
        paths: {
          control: [path.join(reference, "index.d.ts")],
          candidate: [path.join(base, "index.d.ts")],
        },
      },
      files: ["checks.mts"],
    }),
  );
  try {
    run(
      process.execPath,
      [tsc.path, "-p", "tsconfig.json", "--pretty", "false"],
      location,
    );
  } catch (e) {
    console.error(
      [...e.message.matchAll(/checks\.mts\((\d+),/g)]
        .map((m) => names[Number(m[1]) - 5])
        .slice(0, 20),
    );
    throw e;
  }
  console.log(
    names.length,
    "React value assignments agreed across",
    keys.length,
    "inline properties",
  );
};
