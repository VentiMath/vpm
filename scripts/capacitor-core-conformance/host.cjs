"use strict";
// Model the pre-injected shell boundary only. No sign-in, device or network access.
module.exports = function install(platform) {
  const host = globalThis;
  if (platform === "android") host.androidBridge = {};
  if (platform === "ios") host.webkit = { messageHandlers: { bridge: {} } };
  const calls = [],
    handlers = new Map();
  const header = (name, methods, listens = false) => ({
    name,
    methods: [
      ...methods.map((method) => ({ name: method, rtype: "promise" })),
      ...(listens
        ? [
            { name: "addListener", rtype: "callback" },
            {
              name: "removeListener",
              rtype: platform === "ios" ? "promise" : "none",
            },
          ]
        : []),
    ],
  });
  const shell = (host.Capacitor = {
    Plugins: {},
    PluginHeaders:
      platform === "web"
        ? []
        : [
            header("App", ["getLaunchUrl"], true),
            header("GoogleAuth", ["signIn", "signOut"]),
            ...(platform === "ios"
              ? [
                  header("AppleAuth", ["signIn"]),
                  header("Push", ["register"], true),
                ]
              : []),
          ],
    convertFileSrc(value) {
      return "mapped/" + value;
    },
    async nativePromise(name, key, options) {
      calls.push(["promise", name, key, options]);
      if (key === "removeListener") handlers.delete(options.callbackId);
      if (key === "register") return { token: "device" };
      if (key === "getLaunchUrl") return { url: "https://example.test/start" };
      if (key === "signIn") {
        if (options?.cancel)
          throw Object.assign(new Error("cancelled"), { code: "CANCELLED" });
        return name === "GoogleAuth"
          ? { idToken: "id" }
          : { identityToken: "apple", rawNonce: "nonce" };
      }
    },
    nativeCallback(name, key, options, fn) {
      calls.push(["callback", name, key, options]);
      if (key === "removeListener") {
        handlers.delete(options.callbackId);
        return;
      }
      const id = "msg-" + calls.length;
      handlers.set(id, { name, event: options.eventName, fn });
      return id;
    },
  });
  return {
    calls,
    shell,
    handlers,
    emit(name, event, payload) {
      for (const record of handlers.values())
        if (record.name === name && record.event === event) record.fn(payload);
    },
  };
};
