"use strict";
const a = require("node:assert/strict");
const path = require("node:path");
const prism = require("./controls.cjs");
const p = process.env.VPM_LEAF_INSTALL
  ? require("node:module").createRequire(
      path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
    )("vprismjs")
  : require("../../packages/vprismjs");
const samples = [
  [
    "js",
    "import { roles } from './roles';\nconst active = roles.includes('staff');",
  ],
  ["javascript", "const route = { path: '/note', enabled: true };"],
  ["js", "const f = (n) => n + 2;"],
  ["jsx", '<Badge title="Help" onClick={show}>Info</Badge>'],
  ["tsx", "const b = <Field value={name} />;"],
  ["typescript", "interface Options { title: string; value?: number }"],
  ["bash", "npm run build\n# test\nnpm install"],
  ["css", "html { font-size: 62.5%; }"],
  ["html", '<link href="a&amp;b" rel="stylesheet">'],
  ["diff", "+a\n+b\n-old\n"],
  [
    "json",
    JSON.stringify(
      { theme: "dark", layout: ["narrow", false, 4, null] },
      null,
      2,
    ),
  ],
  ["json", '{"html":"<svg>& </code>", "value":-0.25e4}'],
  ["plain", "<b>text & example</b>"],
];
for (const [language, source] of samples) {
  a.equal(
    p.highlight(source, p.languages[language], language),
    prism.highlight(source, prism.languages[language], language),
    language,
  );
}
console.log(samples.length, "highlight checks against Prism 1.30.0");
