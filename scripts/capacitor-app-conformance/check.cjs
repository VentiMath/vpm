"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const [line, os] = process.argv.slice(2);
if (os) {
  Object.defineProperty(globalThis.navigator, "language", {
    value: "fr-CA",
    configurable: true,
  });
  globalThis.window = globalThis;
  const doc = (globalThis.document = new EventTarget());
  doc.hidden = false;
  doc.visibilityState = "visible";
  globalThis.addEventListener = doc.addEventListener.bind(doc);
  globalThis.removeEventListener = doc.removeEventListener.bind(doc);
  const host = require("../capacitor-core-conformance/host.cjs")(os);
  const control = path.join(
    __dirname,
    "../capacitor-core-conformance",
    line === "app" ? "." : "current",
    "node_modules/@capacitor/app",
  );
  const { App } = require(
    line === "vpm"
      ? process.env.VCAP_APP_ENTRY || "../../packages/vcapacitor-app"
      : control,
  );
  require("./exercise.cjs")(App, host, os).then((trace) =>
    process.stdout.write(JSON.stringify(trace)),
  );
} else {
  require("./compare.cjs")((line, os) =>
    JSON.parse(
      execFileSync(process.execPath, [__filename, line, os], {
        encoding: "utf8",
      }),
    ),
  );
}
