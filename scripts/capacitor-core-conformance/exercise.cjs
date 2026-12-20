"use strict";
module.exports = async function exercise(api, host, App) {
  const { Capacitor: c, registerPlugin, WebPlugin } = api;
  const google = registerPlugin("GoogleAuth"),
    apple = registerPlugin("AppleAuth");
  const push = registerPlugin("Push");
  const again = registerPlugin("Push");
  const output = {
    shell: c === host.shell,
    platform: c.getPlatform(),
    native: c.isNativePlatform(),
    plugins: ["GoogleAuth", "AppleAuth", "Push", "Missing"].map((name) =>
      c.isPluginAvailable(name),
    ),
    shared: again === push && c.Plugins.Push === push,
    mapped: c.convertFileSrc("x"),
    events: [],
    calls: host.calls,
  };
  const result = async (fn) => {
    try {
      return await fn();
    } catch (e) {
      return { error: e.code, message: e.message };
    }
  };
  output.google = await result(() => google.signIn());
  output.apple = await result(() => apple.signIn());
  output.token = await result(() => push.register());
  if (output.native) {
    output.cancel = await result(() => google.signIn({ cancel: true }));
    await google.signOut();
    output.missing = await result(() => google.absent());
    const link = await App.addListener("appUrlOpen", (value) =>
      output.events.push(value),
    );
    output.start = await App.getLaunchUrl();
    host.emit("App", "appUrlOpen", { url: "https://example.test/second" });
    await link.remove();
    if (output.platform === "ios") {
      const tap = await again.addListener(
        "notificationActionPerformed",
        (value) => output.events.push(value),
      );
      host.emit("Push", "notificationActionPerformed", { route: "/inbox" });
      await tap.remove();
    }
  } else {
    const client = new WebPlugin();
    client.notifyListeners("ready", 1, true);
    const sub = await client.addListener("ready", (v) => output.events.push(v));
    client.notifyListeners("ready", 2);
    await sub.remove();
    client.notifyListeners("ready", 3);
    let loads = 0;
    const local = registerPlugin("Local", {
      web: async () => {
        loads++;
        return {
          count: 0,
          next() {
            return ++this.count;
          },
        };
      },
    });
    output.local = [await local.next(), await local.next(), loads];
    if (typeof document !== "undefined") {
      const handle = await App.addListener("appStateChange", (state) =>
        output.events.push(state.isActive),
      );
      document.dispatchEvent(new Event("visibilitychange"));
      await handle.remove();
      document.dispatchEvent(new Event("visibilitychange"));
      output.webApp = typeof (await App.getState()).isActive;
    }
  }
  output.outstanding = host.handlers.size;
  return output;
};
