"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/capacitor-core-conformance/current";
const control = fixture + "/node_modules/@capacitor/app";
const url = "https://example.test/launch?a=1#details";

function ios(entry) {
  globalThis.window = globalThis;
  globalThis.webkit = { messageHandlers: { bridge: {} } };
  let active;
  globalThis.Capacitor = {
    PluginHeaders: [
      {
        name: "App",
        methods: [
          { name: "getLaunchUrl", rtype: "promise" },
          { name: "addListener", rtype: "callback" },
          { name: "removeListener", rtype: "promise" },
        ],
      },
    ],
    nativeCallback(name, key, options, fn) {
      if (key === "addListener" && options.eventName === "appUrlOpen")
        active = fn;
      return "subscription";
    },
    async nativePromise(name, key, options) {
      if (key === "getLaunchUrl") return { url };
      if (key === "removeListener" && options.callbackId === "subscription")
        active = undefined;
    },
  };
  const { App } = require(entry);
  const noop = () => {};
  return {
    read: async () => (await App.getLaunchUrl()).url,
    listen: async () => {
      const handle = await App.addListener("appUrlOpen", noop);
      const ok = typeof active === "function";
      await handle.remove();
      return ok && active === undefined;
    },
    startup: async () => {
      let queued;
      const handle = await App.addListener("appUrlOpen", (event) => {
        queued = event.url;
      });
      const pending = App.getLaunchUrl();
      active({ url });
      const launch = await pending;
      await handle.remove();
      return queued === url && launch.url === url && active === undefined;
    },
  };
}
let bridge;
const cases = [
  ["read cold-start URL", "read", url],
  ["subscribe and remove link listener", "listen", true],
  ["listen, receive link, read launch URL and remove", "startup", true],
].map(([name, key, expected]) => ({
  name,
  async: true,
  make(file) {
    bridge ??= ios(file);
    return bridge[key];
  },
  validate: (value) => assert.equal(value, expected),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vcapacitor-core/index.cjs",
      "../vcapacitor-core/web.cjs",
      "../../scripts/check-bun.cjs",
      control,
      fixture + "/node_modules/@capacitor/core",
      fixture + "/package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
