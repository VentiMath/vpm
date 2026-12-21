"use strict";
process.env.NODE_ENV = "production";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/mui-lab-conformance";
const { build } = require(path.join(root, fixture, "build.cjs"));
let renderer;
function scene(name, props) {
  return {
    name,
    make(line) {
      renderer ??= require(build(line));
      return () => renderer.render(props);
    },
    validate(html) {
      if (props.view === "grid") {
        assert.match(html, /MuiMasonry-root/);
        assert.equal(html.match(/<article /g)?.length, props.items.length);
      } else {
        assert.equal(html.match(/<li /g)?.length, props.count);
        assert.equal(
          html.match(/class="MuiTimelineConnector-root/g)?.length,
          props.count - 1,
        );
      }
    },
  };
}
const ids = (count) => Array.from({ length: count }, (_, i) => i);
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "app",
    vpm: "vpm",
    cases: [
      scene("Notes grid, 12 cards SSR", { view: "grid", items: ids(12) }),
      scene("Notification grid, 48 cards SSR", {
        view: "grid",
        items: ids(48),
      }),
      scene("Activity timeline, 12 entries SSR", { view: "feed", count: 12 }),
    ],
    files: [
      "grid.cjs",
      "layout.cjs",
      "feed.cjs",
      "shared.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      ...require("node:fs")
        .readdirSync(root)
        .filter((name) => /^[A-Z].+\.cjs$/.test(name)),
      "../vmui-material/theme.cjs",
      "../../scripts/mui-system-conformance/package-lock.json",
      ...["build.cjs", "server.jsx", "scene.jsx", "package-lock.json"].map(
        (name) => fixture + "/" + name,
      ),
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
