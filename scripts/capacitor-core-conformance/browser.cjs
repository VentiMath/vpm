"use strict";
const path = require("node:path");
const entry =
  process.argv[2] ||
  path.resolve(__dirname, "../../packages/vcapacitor-core/index.mjs");
require("../firebase-client-conformance/scene.cjs")(
  path.join(__dirname, "build.mjs"),
  (run) => {
    require("./compare.cjs")(
      (line, platform, vpm) =>
        run(
          [line, platform, vpm].join("-"),
          JSON.stringify({ line, platform, entry: vpm ? entry : null }),
        ),
      true,
    );
  },
);
