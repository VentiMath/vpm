"use strict";
const { CapacitorException, ExceptionCode, WebPlugin } = require("./web.cjs");

// The native shell installs transport functions and plugin metadata before the bundle runs.
const host = typeof window === "undefined" ? globalThis : window;
const Capacitor = (host.Capacitor ??= {});
const plugins = (Capacitor.Plugins ??= {});
const registry = new Map();
const platform =
  Capacitor.getPlatform ??
  (() => {
    if (host.androidBridge) return "android";
    if (host.webkit?.messageHandlers?.bridge) return "ios";
    return "web";
  });
const metadata = (name) =>
  Capacitor.PluginHeaders?.find((entry) => entry.name === name);
function missing(name, key, hasPlugin) {
  const subject = hasPlugin ? `"${name}.${key}()"` : `"${name}" plugin`;
  return new CapacitorException(
    `${subject} is not implemented on ${Capacitor.getPlatform()}`,
    ExceptionCode.Unimplemented,
  );
}

function nativeCall(name, method, args) {
  return method.rtype === "promise"
    ? Capacitor.nativePromise(name, method.name, args[0])
    : Capacitor.nativeCallback(name, method.name, args[0], args[1]);
}

async function subscribe(name, methods, eventName, listener) {
  const detach = methods.get("removeListener");
  if (!detach) throw missing(name, "removeListener", true);
  let removal, callbackId;
  // A retained action can arrive synchronously. If registration then
  // fails, a bridge still holding the callback must not deliver it again.
  try {
    callbackId = await Capacitor.nativeCallback(
      name,
      "addListener",
      { eventName },
      (...values) => {
        if (!removal) listener?.(...values);
      },
    );
  } catch (error) {
    listener = null;
    throw error;
  }
  // Native shells can use either transport for removal. Keep the ID opaque.
  return {
    remove() {
      return (removal ??= Promise.resolve()
        .then(() => nativeCall(name, detach, [{ eventName, callbackId }]))
        .then(
          () => {
            listener = null;
          },
          (error) => {
            removal = undefined;
            throw error;
          },
        ));
    },
  };
}

function webLoader(source) {
  let pending;
  if (typeof source !== "function") return () => source;
  return () => {
    // Publish the pending load before invoking the factory, even for synchronous throws.
    return (pending ??= Promise.resolve()
      .then(() => source())
      .catch((error) => {
        pending = undefined;
        throw error;
      }));
  };
}

function registerPlugin(name, implementations = {}) {
  if (registry.has(name)) return registry.get(name).plugin;
  const current = Capacitor.getPlatform();
  const spec = metadata(name);
  const native = new Map(spec?.methods?.map((method) => [method.name, method]));
  const source = Object.hasOwn(implementations, current)
    ? implementations[current]
    : undefined;
  const load = source && webLoader(source);
  function bind(key) {
    const method = native.get(key);
    if (method) {
      if (key === "addListener")
        return (event, fn) => subscribe(name, native, event, fn);
      return (...args) => {
        try {
          return Promise.resolve(nativeCall(name, method, args));
        } catch (error) {
          return Promise.reject(error);
        }
      };
    }
    return async (...args) => {
      const target = load && (await load());
      if (
        target &&
        typeof target[key] === "function" &&
        target[key] !== Object.prototype[key]
      ) {
        return target[key](...args);
      }
      throw missing(name, key, Boolean(spec || target));
    };
  }
  // A plugin is a namespace. Reading it must never schedule a bridge call.
  const cache = Object.create(null);
  cache.toJSON = () => ({});
  const plugin = new Proxy(cache, {
    get(obj, key) {
      if (
        typeof key !== "string" ||
        key === "then" ||
        key === "constructor" ||
        key === "__proto__"
      )
        return undefined;
      return (obj[key] ??= bind(key));
    },
  });
  Object.defineProperty(plugins, name, {
    value: plugin,
    configurable: true,
    writable: true,
    enumerable: true,
  });
  registry.set(name, { plugin, available: !!source });
  return plugin;
}

Object.assign(Capacitor, {
  getPlatform: platform,
  isNativePlatform:
    Capacitor.isNativePlatform ?? (() => Capacitor.getPlatform() !== "web"),
  convertFileSrc: Capacitor.convertFileSrc ?? ((value) => value),
  isPluginAvailable: (name) =>
    registry.get(name)?.available || !!metadata(name),
  registerPlugin,
  Exception: CapacitorException,
  DEBUG: Capacitor.DEBUG ?? false,
  isLoggingEnabled: Capacitor.isLoggingEnabled ?? false,
});
module.exports = {
  Capacitor,
  registerPlugin,
  WebPlugin,
  CapacitorException,
  ExceptionCode,
};
