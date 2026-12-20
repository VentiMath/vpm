"use strict";

const core = require("vfirebase-app");
const { Component } = require("vfirebase-component");
const { ErrorFactory, createSubscribe, deepExtend } = require("vfirebase-util");
const errors = new ErrorFactory("app-compat", "Firebase", {
  "no-app":
    "No Firebase App '{$appName}' has been created - call Firebase App.initializeApp()",
  "invalid-app-argument":
    "firebase.{$service}() takes either no argument or a Firebase App instance.",
});

function createFirebaseNamespace() {
  // Only the modular registry owns client lifetimes. A name can be reused
  // while the old client's asynchronous cleanup is still running.
  const wrappers = new WeakMap();

  class Client {
    constructor(delegate) {
      this._delegate = delegate;
      this.firebase = ns;
      this.container = delegate.container;
      this._addComponent(new Component("app-compat", () => this, "PUBLIC"));
    }
    get name() {
      return this._delegate.name;
    }
    get options() {
      return this._delegate.options;
    }
    get automaticDataCollectionEnabled() {
      return this._delegate.automaticDataCollectionEnabled;
    }
    set automaticDataCollectionEnabled(enabled) {
      this._delegate.automaticDataCollectionEnabled = enabled;
    }
    async delete() {
      wrappers.delete(this._delegate);
      await core.deleteApp(this._delegate);
    }
    toJSON() {
      const { name, options, automaticDataCollectionEnabled } = this;
      return { name, options, automaticDataCollectionEnabled };
    }
    _addComponent(component) {
      core._addComponent(this._delegate, component);
    }
    _addOrOverwriteComponent(component) {
      core._addOrOverwriteComponent(this._delegate, component);
    }
    _removeServiceInstance(name, key) {
      core._removeServiceInstance(this._delegate, name, key);
    }
    _getService(name, identifier) {
      this._delegate.checkDestroyed();
      const provider = core._getProvider(this._delegate, name);
      if (
        provider.getComponent()?.instantiationMode === "EXPLICIT" &&
        !provider.isInitialized(identifier)
      ) {
        provider.initialize({ instanceIdentifier: identifier });
      }
      return provider.getImmediate({ identifier });
    }
  }

  function app(name = core._DEFAULT_ENTRY_NAME) {
    const client = wrappers.get(core._apps.get(name));
    if (!client) throw errors.create("no-app", { appName: name });
    return client;
  }
  app.App = Client;
  function initializeApp(options, settings) {
    const delegate = core.initializeApp(options, settings);
    const existing = wrappers.get(delegate);
    if (existing) return existing;
    const client = new Client(delegate);
    wrappers.set(delegate, client);
    return client;
  }
  function registerComponent(entry) {
    const key = entry.name;
    const method = key.endsWith("-compat") ? key.slice(0, -7) : key;
    if (entry.type !== "PUBLIC") {
      core._registerComponent(entry);
      return null;
    }
    if (Object.hasOwn(ns, method) && Object.hasOwn(Client.prototype, method))
      return ns[method];
    if (!method || method in ns || method in Client.prototype) {
      throw new Error("Service name conflicts with the Firebase namespace");
    }
    // SDKs publish constructors and static helpers on their service function.
    const access = function (client = app()) {
      if (typeof client?.[method] !== "function")
        throw errors.create("invalid-app-argument", { service: key });
      return client[method]();
    };
    deepExtend(access, entry.serviceProps);
    Object.defineProperty(Client.prototype, method, {
      configurable: true,
      enumerable: true,
      writable: true,
      value: function (identifier) {
        return this._getService(
          key,
          entry.multipleInstances ? identifier : undefined,
        );
      },
    });
    ns[method] = access;
    core._registerComponent(entry);
    return access;
  }
  const ns = {
    initializeApp,
    app,
    get apps() {
      // The common case needs one fresh, single-element snapshot.
      let active;
      for (const delegate of core._apps.values()) {
        const client = wrappers.get(delegate);
        if (!client) continue;
        if (active) active.push(client);
        else active = [client];
      }
      return active ?? [];
    },
    registerVersion: core.registerVersion,
    onLog: core.onLog,
    setLogLevel: core.setLogLevel,
    SDK_VERSION: core.SDK_VERSION,
    INTERNAL: {
      registerComponent,
      removeApp(name) {
        wrappers.delete(core._apps.get(name));
      },
      useAsService(_app, key) {
        return key === "serverAuth" ? null : key;
      },
      createFirebaseNamespace,
      extendNamespace: (props) => deepExtend(ns, props),
      modularAPIs: core,
      createSubscribe,
      ErrorFactory,
      deepExtend,
    },
  };
  ns.__esModule = true;
  ns.default = ns;
  return ns;
}
core.registerVersion("@firebase/app-compat", "0.5.24");
module.exports = createFirebaseNamespace();
