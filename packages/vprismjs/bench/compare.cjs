"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/reader-conformance/";
const site = require(path.join(root, fixture, "controls.cjs")),
  subject = require("../index.cjs");
const upstream = "prismjs",
  vpm = "vprismjs";
const cases = [
  [
    "Role configuration",
    "js",
    "import { roles } from './roles';\nconst staff = { access: ['staff', 'admin'], url: '/calendar' };",
  ],
  [
    "Settings JSON",
    "json",
    JSON.stringify(
      {
        appearance: { contrast: true, scale: 1.25 },
        routes: Array.from({ length: 18 }, (_, i) => ({
          id: i,
          visible: i % 2 === 0,
          label: "Group " + i,
        })),
      },
      null,
      2,
    ),
  ],
  ["JSX example", "jsx", '<Badge title="Details" onClick={show}>View</Badge>'],
  ["Setup commands", "bash", "# Prepare\nnpm install\nnpm run build"],
].map(([name, lang, source]) => {
  const expected = site.highlight(source, site.languages[lang], lang);
  return {
    name,
    make(line) {
      const p = line === upstream ? site : subject;
      return () => p.highlight(source, p.languages[lang], lang);
    },
    validate(value) {
      assert.equal(value, expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "scan.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "controls.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
