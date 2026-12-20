"use strict";
const path = require("node:path");
const entry =
  process.argv[2] ||
  path.resolve(__dirname, "../../packages/vcapacitor-app/index.mjs");
require("../firebase-client-conformance/scene.cjs")(
  path.join(__dirname, "../capacitor-core-conformance/build.mjs"),
  (run) =>
    require("./compare.cjs")((line, platform) =>
      run(
        [line, platform].join("-"),
        JSON.stringify({
          line,
          platform,
          appScene: true,
          appEntry: line === "vpm" ? entry : null,
        }),
      ),
    ),
);
