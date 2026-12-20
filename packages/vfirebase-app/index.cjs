"use strict";

const { Component, ComponentContainer } = require("vfirebase-component");
const { Logger, setLogLevel, setUserLogHandler } = require("vfirebase-logger");
const {
  FirebaseError,
  ErrorFactory,
  deepEqual,
  getDefaultAppConfig,
  getModularInstance,
} = require("vfirebase-util");
const { createHeartbeat } = require("./heartbeat.cjs");

const SDK_VERSION = "13.5.0";
const DEFAULT = "[DEFAULT]";
const clients = new Map(),
  definitions = new Map(),
  deletions = new WeakMap();
const log = new Logger("@firebase/app");
const errors = new ErrorFactory("app", "Firebase", {
  "no-app":
    "No Firebase App '{$appName}' has been created - call initializeApp() first",
  "no-options":
    "Need to provide options, when not being deployed to hosting via source.",
  "bad-app-name": "Illegal App name: '{$appName}'",
  "app-deleted": "Firebase App named '{$appName}' already deleted",
  "duplicate-app":
    "Firebase App named '{$appName}' already exists with different {$mismatchedParam}",
  "invalid-log-argument":
    "First argument to `onLog` must be null or a function.",
});

class Client {
  #name;
  #options;
  #collection;
  isDeleted = false;
  constructor(options, config) {
    this.#name = config.name;
    this.#options = { ...options };
    this.#collection = config.automaticDataCollectionEnabled;
    this.config = config;
    this.container = new ComponentContainer(this.#name);
    // Register providers before publishing this app to any waiting services.
    for (const entry of definitions.values())
      this.container.addComponent(entry);
    this.container.addComponent(new Component("app", () => this, "PUBLIC"));
  }
  checkDestroyed() {
    if (this.isDeleted)
      throw errors.create("app-deleted", { appName: this.#name });
  }
  get name() {
    this.checkDestroyed();
    return this.#name;
  }
  get options() {
    this.checkDestroyed();
    return this.#options;
  }
  get automaticDataCollectionEnabled() {
    this.checkDestroyed();
    return this.#collection;
  }
  set automaticDataCollectionEnabled(value) {
    this.checkDestroyed();
    this.#collection = value;
  }
}

const defaultConfig = Object.freeze({
  name: DEFAULT,
  automaticDataCollectionEnabled: true,
});
function initializeApp(options, settings) {
  const config =
    settings == null
      ? defaultConfig
      : typeof settings === "object"
        ? { ...defaultConfig, ...settings }
        : { name: settings, automaticDataCollectionEnabled: true };
  const name = config.name;
  if (typeof name !== "string" || !name)
    throw errors.create("bad-app-name", { appName: name });
  options ??= getDefaultAppConfig();
  if (!options) throw errors.create("no-options");
  const existing = clients.get(name);
  if (existing) {
    const sameOptions = deepEqual(existing.options, options);
    if (sameOptions && deepEqual(existing.config, config)) return existing;
    // Neither the message nor customData should echo either configuration.
    throw errors.create("duplicate-app", {
      appName: name,
      mismatchedParam: sameOptions ? "config" : "options",
    });
  }
  const client = new Client(options, config);
  clients.set(name, client);
  return client;
}
function getApp(name = DEFAULT) {
  const client = clients.get(name);
  if (client) return client;
  if (name === DEFAULT) {
    const options = getDefaultAppConfig();
    if (options) return initializeApp(options);
  }
  throw errors.create("no-app", { appName: name });
}
function getApps() {
  return Array.from(clients.values());
}
async function deleteApp(input) {
  const client = getModularInstance(input);
  const name = client.name;
  const pending = deletions.get(client);
  if (pending) return pending;
  if (clients.get(name) !== client) return;
  clients.delete(name);
  const cleanup = Promise.resolve().then(async () => {
    try {
      await Promise.all(
        client.container.getProviders().map((provider) => provider.delete()),
      );
    } finally {
      client.isDeleted = true;
    }
  });
  deletions.set(client, cleanup);
  return cleanup;
}

function _addComponent(app, entry) {
  const box = app.container;
  if (!box.getProvider(entry.name).isComponentSet()) box.addComponent(entry);
}
function _addOrOverwriteComponent(app, entry) {
  app.container.addOrOverwriteComponent(entry);
}
function _registerComponent(entry) {
  if (definitions.has(entry.name)) return false;
  definitions.set(entry.name, entry);
  for (const app of clients.values()) _addComponent(app, entry);
  return true;
}
function _getProvider(app, name) {
  const box = app.container;
  const heartbeat = box
    .getProvider("heartbeat")
    .getImmediate({ optional: true });
  if (heartbeat) heartbeat.triggerHeartbeat().catch(() => {});
  return box.getProvider(name);
}
function _removeServiceInstance(app, name, key) {
  app.container.getProvider(name).clearInstance(key);
}
function onLog(callback, options) {
  if (callback !== null && typeof callback !== "function")
    throw errors.create("invalid-log-argument");
  setUserLogHandler(callback, options);
}

const shortNames = new Map([
  ["firebase", "fire-js-all"],
  ["@firebase/app", "fire-core"],
  ["@firebase/auth", "fire-auth"],
  ["@firebase/firestore", "fire-fst"],
  ["@firebase/database", "fire-rtdb"],
  ["@firebase/storage", "fire-gcs"],
  ["@firebase/functions", "fire-fn"],
  ["@firebase/analytics", "fire-analytics"],
  ["@firebase/app-check", "fire-app-check"],
  ["@firebase/installations", "fire-iid"],
]);
function registerVersion(library, version, variant) {
  const id = library.replace(/-compat$/, "");
  const short = shortNames.get(id);
  const name =
    (short ? short + library.slice(id.length) : library) +
    (variant ? "-" + variant : "");
  if (/[\s/]/.test(name) || /[\s/]/.test(version)) {
    log.warn(
      "Unable to register library with whitespace or slash in name or version",
    );
    return;
  }
  _registerComponent(
    new Component(
      name + "-version",
      () => ({ library: name, version }),
      "VERSION",
    ),
  );
}
function platform(box) {
  return {
    getPlatformInfoString() {
      const info = [];
      for (const provider of box.getProviders()) {
        if (provider.getComponent()?.type !== "VERSION") continue;
        const { library, version } = provider.getImmediate();
        info.push(library + "/" + version);
      }
      return info.join(" ");
    },
  };
}

_registerComponent(new Component("platform-logger", platform, "PRIVATE"));
_registerComponent(
  new Component(
    "heartbeat",
    (box) =>
      createHeartbeat(
        box.getProvider("app").getImmediate(),
        box.getProvider("platform-logger").getImmediate(),
      ),
    "PRIVATE",
  ),
);
registerVersion(
  "@firebase/app",
  "0.16.8",
  typeof window === "undefined" ? "node" : undefined,
);
registerVersion("@firebase/app", "0.16.8", "vpm");
registerVersion("fire-js", "");

const has = (v, key) => v !== null && typeof v === "object" && key in v;
module.exports = {
  FirebaseError,
  SDK_VERSION,
  initializeApp,
  getApp,
  getApps,
  deleteApp,
  registerVersion,
  onLog,
  setLogLevel,
  _DEFAULT_ENTRY_NAME: DEFAULT,
  _apps: clients,
  _components: definitions,
  _registerComponent,
  _getProvider,
  _addComponent,
  _addOrOverwriteComponent,
  _removeServiceInstance,
  _clearComponents: () => definitions.clear(),
  _isFirebaseApp: (value) => has(value, "options"),
  _isFirebaseServerApp: (value) => has(value, "settings"),
  _isFirebaseServerAppSettings: (value) =>
    [
      "authIdToken",
      "appCheckToken",
      "releaseOnDeref",
      "automaticDataCollectionEnabled",
    ].some((key) => has(value, key)),
};
