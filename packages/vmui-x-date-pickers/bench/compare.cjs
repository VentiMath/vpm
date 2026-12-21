"use strict";
process.env.NODE_ENV = "production";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/mui-x-date-pickers-conformance";
const { build } = require(path.join(root, fixture, "build.cjs"));
let renderer;
function field(name, props, matches) {
  return {
    name,
    make(line) {
      renderer ??= require(build(line));
      return () => renderer.render(props);
    },
    validate(html) {
      for (const expected of matches) assert.ok(html.includes(expected));
      assert.doesNotMatch(html, /Invalid Date|role="gridcell"/);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "app",
    vpm: "vpm",
    cases: [
      field("Event start and end SSR", { pair: true }, [
        "02/14/2028 01:35 PM",
        "02/24/2028 05:10 PM",
      ]),
      field("Empty reminder SSR", { note: true }, ["Set Reminder", "hidden"]),
      field(
        "Saved reminder SSR",
        { note: true, initial: "2028-02-19T23:59:59" },
        ["Set Reminder", "02/19/2028 11:59 PM"],
      ),
    ],
    files: [
      "index.cjs",
      "picker.cjs",
      "locale.cjs",
      "dates.cjs",
      "panel.cjs",
      "AdapterDateFns.cjs",
      "DateTimePicker.cjs",
      "LocalizationProvider.cjs",
      "bench/compare.cjs",
      "PROVENANCE.json",
      "package.json",
      "../vmui-material/theme.cjs",
      "../vmui-material/text-field.cjs",
      "../vdate-fns/index.cjs",
      "../../scripts/mui-system-conformance/package-lock.json",
      "../../scripts/date-fns-conformance/package-lock.json",
      ...["build.cjs", "package-lock.json", "scene.jsx", "server.jsx"].map(
        (file) => fixture + "/" + file,
      ),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
