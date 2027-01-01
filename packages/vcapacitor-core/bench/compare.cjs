"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/capacitor-core-conformance/current";
const control = fixture + "/node_modules/@capacitor/core";

function ios(file) {
  globalThis.window = globalThis;
  globalThis.webkit = { messageHandlers: { bridge: {} } };
  let active;
  globalThis.Capacitor = {
    PluginHeaders: [
      {
        name: "Push",
        methods: [
          { name: "addListener", rtype: "callback" },
          { name: "removeListener", rtype: "promise" },
          { name: "register", rtype: "promise" },
        ],
      },
    ],
    nativeCallback(name, key, options, fn) {
      active = fn;
      return "42";
    },
    async nativePromise(name, key, options) {
      if (key === "register") return { token: "test-device" };
      if (key === "removeListener" && options.callbackId === "42")
        active = undefined;
    },
  };
  const { Capacitor, registerPlugin } = require(file);
  const push = registerPlugin("Push");
  const callback = () => {};
  const navigation = registerPlugin("Push");
  return {
    platform: () => Capacitor.isNativePlatform() && Capacitor.getPlatform(),
    token: async () => (await push.register()).token,
    delivery: async () => {
      let received;
      const sub = await navigation.addListener(
        "notificationActionPerformed",
        (event) => {
          received = event;
        },
      );
      const request = push.register();
      active({ route: "/inbox", deliveryId: "abc" });
      const token = (await request).token;
      await sub.remove();
      return (
        received.route === "/inbox" &&
        received.deliveryId === "abc" &&
        token === "test-device" &&
        active === undefined
      );
    },
    subscribe: async () => {
      const sub = await push.addListener(
        "notificationActionPerformed",
        callback,
      );
      const attached = typeof active === "function";
      await sub.remove();
      return attached && active === undefined;
    },
  };
}
const cases = [
  ["native platform and name", "platform", "ios", false],
  ["push registration with simulated reply", "token", "test-device", true],
  ["notification during device registration", "delivery", true, true],
  ["listen and unsubscribe with simulated reply", "subscribe", true, true],
].map(([name, method, expected, async]) => ({
  name,
  async,
  make: (file) => {
    // One shell per worker, shared across all cases.
    bridge ??= ios(file);
    return bridge[method];
  },
  validate: (value) => assert.equal(value, expected),
}));
let bridge;
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "web.cjs",
      "index.mjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      control,
      fixture + "/package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
