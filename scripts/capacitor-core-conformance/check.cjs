"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const [line, os, vpm] = process.argv.slice(2);
if (os) {
  globalThis.window = globalThis;
  const host = require("./host.cjs")(os);
  const api = require(
    vpm === "true"
      ? process.env.VCAP_ENTRY || "../../packages/vcapacitor-core/index.cjs"
      : require.resolve("@capacitor/core", {
          paths: [line === "app" ? __dirname : path.join(__dirname, "current")],
        }),
  );
  require("./exercise.cjs")(api, host, api.registerPlugin("App")).then((data) =>
    process.stdout.write(JSON.stringify(data)),
  );
} else {
  require("./compare.cjs")((line, os, vpm) =>
    JSON.parse(
      execFileSync(process.execPath, [__filename, line, os, String(vpm)], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }),
    ),
  );
}
