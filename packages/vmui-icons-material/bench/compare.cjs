"use strict";
process.env.NODE_ENV = "production";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/mui-icons-material-conformance";
const { build } = require(path.join(root, fixture, "build.cjs"));
const names = require(path.join(root, fixture, "names.cjs"));
let render;
function scenario(name, symbols, options) {
  return {
    name,
    make(line) {
      render ??= require(build(line)).render;
      return () => render(symbols, options);
    },
    validate(html) {
      assert.equal(html.match(/<svg /g).length, symbols.length);
      assert.equal(html.match(/<path /g).length >= symbols.length, true);
      assert.match(html, /viewBox="0 0 24 24"/);
      if (options.titleAccess)
        assert.ok(html.includes("<title>" + options.titleAccess + "</title>"));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "app",
    vpm: "vpm",
    cases: [
      scenario("Share with title SSR", ["Share"], { titleAccess: "Share" }),
      scenario("Season arrows SSR", ["ChevronLeft", "ChevronRight"], {}),
      scenario(
        "Contest actions SSR",
        ["CheckCircle", "ContentCopy", "Edit", "Print", "OpenInNew"],
        { fontSize: "small", color: "primary" },
      ),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "draw.cjs",
      "bench/compare.cjs",
      ...names.map((name) => name + ".cjs"),
      "../vmui-material/text.cjs",
      "../../scripts/mui-system-conformance/package-lock.json",
      ...["build.cjs", "names.cjs", "package-lock.json", "server.jsx"].map(
        (f) => fixture + "/" + f,
      ),
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
