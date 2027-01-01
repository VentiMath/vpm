"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  Capacitor,
  CapacitorException,
  ExceptionCode,
  WebPlugin,
  registerPlugin,
} = require(process.env.VCAP_ENTRY || "../index.cjs");

test("server has the web platform without a DOM or transport", async () => {
  assert.equal(Capacitor.getPlatform(), "web");
  assert.equal(Capacitor.isNativePlatform(), false);
  assert.equal(Capacitor.convertFileSrc("file:///cache"), "file:///cache");
  const apple = registerPlugin("AppleAuth");
  assert.equal(Capacitor.isPluginAvailable("AppleAuth"), false);
  await assert.rejects(
    apple.signIn(),
    (err) =>
      err instanceof CapacitorException &&
      err.code === ExceptionCode.Unimplemented,
  );
  assert.equal(await Promise.resolve(apple), apple);
  assert.equal(JSON.stringify(apple), "{}");
});
test("overlapping registrations share one plugin and one lazy initializer", async () => {
  let loads = 0;
  const plugin = registerPlugin("Push", {
    web: async () => {
      loads++;
      return {
        count: 0,
        register() {
          return ++this.count;
        },
      };
    },
  });
  assert.equal(Capacitor.registerPlugin("Push"), plugin);
  assert.equal(Capacitor.isPluginAvailable("Push"), true);
  assert.equal(loads, 0);
  assert.equal(plugin.register, plugin.register);
  assert.deepEqual(
    await Promise.all([plugin.register(), plugin.register()]),
    [1, 2],
  );
  assert.equal(loads, 1);
  await assert.rejects(plugin.absent(), { code: "UNIMPLEMENTED" });
});
test("a failed import can be retried, even after synchronous failure", async () => {
  let loads = 0;
  const plugin = registerPlugin("Cold", {
    web() {
      if (++loads === 1) throw new Error("offline");
      return { start: () => 1 };
    },
  });
  const results = await Promise.allSettled([plugin.start(), plugin.start()]);
  assert.deepEqual(
    results.map((v) => v.status),
    ["rejected", "rejected"],
  );
  assert.equal(await plugin.start(), 1);
  assert.equal(loads, 2);
});
test("the registry and method lookup ignore prototype entries", async () => {
  const before = Object.getPrototypeOf(Capacitor.Plugins);
  const plugin = registerPlugin(
    "__proto__",
    Object.create({ web: { get: () => 42 } }),
  );
  assert.equal(Object.getPrototypeOf(Capacitor.Plugins), before);
  assert.equal(Capacitor.Plugins.__proto__, plugin);
  assert.equal(Capacitor.isPluginAvailable("__proto__"), false);
  await assert.rejects(plugin.get(), { code: "UNIMPLEMENTED" });
});
test("retained events drain once and equal listeners have independent handles", async () => {
  const web = new WebPlugin(),
    seen = [],
    fn = (x) => seen.push(x);
  web.notifyListeners("tap", 1, true);
  web.notifyListeners("tap", 2, true);
  const a = await web.addListener("tap", fn);
  const b = await web.addListener("tap", fn);
  web.notifyListeners("tap", 3);
  await a.remove();
  await a.remove();
  web.notifyListeners("tap", 4);
  await b.remove();
  assert.equal(web.hasListeners("tap"), false);
  assert.deepEqual(seen, [1, 2, 3, 3, 4]);
  assert.equal(web.unavailable().code, "UNAVAILABLE");
  assert.equal(web.unimplemented().code, "UNIMPLEMENTED");
});
test("browser events attach once and an old handle cannot detach a newer listener", async () => {
  const previous = globalThis.window,
    target = new EventTarget();
  globalThis.window = target;
  try {
    const web = new WebPlugin(),
      seen = [];
    web.registerWindowListener("focus", "active");
    const old = await web.addListener("active", (e) => seen.push(e.type));
    target.dispatchEvent(new Event("focus"));
    await web.removeAllListeners();
    const current = await web.addListener("active", (e) => seen.push(e.type));
    await old.remove();
    target.dispatchEvent(new Event("focus"));
    await current.remove();
    target.dispatchEvent(new Event("focus"));
    assert.deepEqual(seen, ["focus", "focus"]);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
test("failed unsubscribe can retry and late delivery cannot outlive successful removal", async () => {
  let emit,
    attempts = 0;
  // Bun shares the plugin registry with the web App tests in the full suite.
  const pluginName = "NativeRemovalProbe";
  const seen = [];
  Capacitor.PluginHeaders = [
    {
      name: pluginName,
      methods: [
        { name: "addListener", rtype: "callback" },
        { name: "removeListener", rtype: "promise" },
      ],
    },
  ];
  Capacitor.nativeCallback = (plugin, method, options, callback) => {
    emit = callback;
    return "00007";
  };
  Capacitor.nativePromise = async (plugin, method, options) => {
    assert.deepEqual(
      [plugin, method, options],
      [
        pluginName,
        "removeListener",
        { callbackId: "00007", eventName: "appUrlOpen" },
      ],
    );
    if (++attempts === 1) throw new Error("transport");
  };
  try {
    const app = registerPlugin(pluginName);
    const handle = await app.addListener("appUrlOpen", (event) =>
      seen.push(event),
    );
    emit(1);
    await assert.rejects(handle.remove(), /transport/);
    emit(2);
    await Promise.all([handle.remove(), handle.remove()]);
    emit(3);
    assert.equal(attempts, 2);
    assert.deepEqual(seen, [1, 2]);
  } finally {
    delete Capacitor.PluginHeaders;
    delete Capacitor.nativePromise;
    delete Capacitor.nativeCallback;
  }
});

test("a queued native event may arrive before the subscription resolves", async () => {
  const seen = [];
  Capacitor.PluginHeaders = [
    {
      name: "Launch",
      methods: [
        { name: "addListener", rtype: "callback" },
        { name: "removeListener", rtype: "none" },
      ],
    },
  ];
  Capacitor.nativeCallback = (_name, method, options, cb) => {
    if (method === "addListener") {
      cb({ route: "/queued" });
      return "0";
    }
    seen.push(options.callbackId);
  };
  try {
    const links = registerPlugin("Launch");
    const handle = await links.addListener("url", ({ route }) =>
      seen.push(route),
    );
    await handle.remove();
    assert.deepEqual(seen, ["/queued", "0"]);
  } finally {
    delete Capacitor.PluginHeaders;
    delete Capacitor.nativeCallback;
  }
});

test("a rejected push registration cannot deliver again after a successful retry", async () => {
  const registered = [];
  const received = [];
  Capacitor.PluginHeaders = [
    {
      name: "PushRetry",
      methods: [
        { name: "addListener", rtype: "callback" },
        { name: "removeListener", rtype: "none" },
        { name: "register", rtype: "promise" },
      ],
    },
  ];
  Capacitor.nativeCallback = (_, method, options, callback) => {
    if (method === "removeListener") {
      assert.equal(options.callbackId, "id-3");
      return;
    }
    registered.push(callback);
    if (registered.length === 1) throw new Error("listener unavailable");
    if (registered.length === 2)
      return Promise.reject(new Error("bridge restarting"));
    callback({ route: "/queued", deliveryId: "42" });
    return "id-3";
  };
  Capacitor.nativePromise = async () => ({ token: "synthetic" });
  try {
    const device = registerPlugin("PushRetry");
    const navigation = registerPlugin("PushRetry");
    assert.equal(device, navigation);
    const subscribe = () =>
      navigation.addListener("notificationActionPerformed", (data) =>
        received.push(data),
      );
    await assert.rejects(subscribe(), /unavailable/);
    await assert.rejects(subscribe(), /restarting/);
    const handle = await subscribe();
    assert.equal((await device.register()).token, "synthetic");
    registered[0]({ route: "/old" });
    registered[1]({ route: "/expired" });
    registered[2]({ route: "/live", deliveryId: "43" });
    await handle.remove();
    registered[2]({ route: "/removed" });
    assert.deepEqual(received, [
      { route: "/queued", deliveryId: "42" },
      { route: "/live", deliveryId: "43" },
    ]);
  } finally {
    delete Capacitor.PluginHeaders;
    delete Capacitor.nativeCallback;
    delete Capacitor.nativePromise;
  }
});
