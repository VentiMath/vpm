import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Capacitor, registerPlugin } from "vcapacitor-core";
import { App } from "vcapacitor-app";

const require = createRequire(import.meta.url);
const fromApp = createRequire(require.resolve("vcapacitor-app"));
const core = require("vcapacitor-core");

// A duplicated bridge can appear to work on web while native listeners
// register against a different plugin registry. Check resolution as well.
assert.equal(fromApp.resolve("vcapacitor-core"), require.resolve("vcapacitor-core"));
assert.equal(App, require("vcapacitor-app").App);
assert.equal(App, Capacitor.Plugins.App);
assert.equal(Capacitor, core.Capacitor);
assert.equal(registerPlugin("Push"), core.registerPlugin("Push"));
