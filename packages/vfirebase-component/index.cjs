"use strict";
const DEFAULT = "[DEFAULT]";

class Component {
  multipleInstances = false;
  serviceProps = {};
  instantiationMode = "LAZY";
  onInstanceCreated = null;
  constructor(name, instanceFactory, type) {
    this.name = name;
    this.instanceFactory = instanceFactory;
    this.type = type;
  }
  setMultipleInstances(enabled) {
    this.multipleInstances = enabled;
    return this;
  }
  setServiceProps(props) {
    this.serviceProps = props;
    return this;
  }
  setInstantiationMode(mode) {
    this.instantiationMode = mode;
    return this;
  }
  setInstanceCreatedCallback(callback) {
    this.onInstanceCreated = callback;
    return this;
  }
}

class ComponentContainer {
  #providers = new Map();
  constructor(name) {
    this.name = name;
  }
  getProvider(name) {
    let provider = this.#providers.get(name);
    if (!provider) {
      provider = new Provider(name, this);
      this.#providers.set(name, provider);
    }
    return provider;
  }
  getProviders() {
    return Array.from(this.#providers.values());
  }
  addComponent(component) {
    const provider = this.getProvider(component.name);
    if (provider.isComponentSet())
      throw Error(
        "Component " +
          component.name +
          " has already been registered with " +
          this.name,
      );
    provider.setComponent(component);
  }
  addOrOverwriteComponent(component) {
    const key = component.name;
    if (this.#providers.get(key)?.isComponentSet()) this.#providers.delete(key);
    this.addComponent(component);
  }
}

function pending() {
  if (Promise.withResolvers) return Promise.withResolvers();
  const result = {};
  result.promise = new Promise((resolve, reject) => {
    result.resolve = resolve;
    result.reject = reject;
  });
  return result;
}

function notify(callback, ...args) {
  // An observer failure must not roll back an already published service.
  try {
    callback(...args);
  } catch {}
}

class Provider {
  #container;
  #component = null;
  #services = new Map();
  #requests = new Map();
  #subscriptions;
  // Factories are synchronous. Only nested lookups need a cycle check.
  #building = [];

  constructor(name, container) {
    this.name = name;
    this.#container = container;
  }
  getComponent() {
    return this.#component;
  }
  isComponentSet() {
    return this.#component !== null;
  }
  #key(id = DEFAULT) {
    return this.#component && !this.#component.multipleInstances ? DEFAULT : id;
  }
  // Until registration, callers cannot tell if different names are aliases.
  // Keep all earlier promises and subscriptions alive across that decision.
  #combineAliases() {
    let primary;
    for (const request of this.#requests.values()) {
      if (primary) primary.promise.then(request.resolve, request.reject);
      else primary = request;
    }
    if (primary) {
      this.#requests.clear();
      this.#requests.set(DEFAULT, primary);
    }
    if (this.#subscriptions?.size) {
      const merged = new Set();
      for (const group of this.#subscriptions.values())
        for (const cb of group) merged.add(cb);
      this.#subscriptions.clear();
      this.#subscriptions.set(DEFAULT, merged);
    }
  }
  setComponent(component) {
    if (component.name !== this.name)
      throw Error(
        "Mismatching Component " +
          component.name +
          " for Provider " +
          this.name +
          ".",
      );
    if (this.#component)
      throw Error("Component for " + this.name + " has already been provided");
    this.#component = component;
    const eager = component.instantiationMode === "EAGER";
    if (!component.multipleInstances) {
      const requests = this.#requests;
      if (
        this.#subscriptions?.size ||
        requests.size > 1 ||
        (requests.size === 1 && !requests.has(DEFAULT))
      )
        this.#combineAliases();
      if (
        eager ||
        (requests.size && component.instantiationMode !== "EXPLICIT")
      )
        this.#tryCreate(DEFAULT);
      return;
    }
    if (component.instantiationMode === "EXPLICIT") return;
    if (eager) this.#tryCreate(DEFAULT);
    if (this.#requests.size)
      for (const key of [...this.#requests.keys()]) this.#tryCreate(key);
  }
  #tryCreate(key) {
    if (this.#services.has(key) || this.#building.includes(key)) return;
    // Registration itself still succeeds on a failed eager attempt.
    // initialize rejects any waiting caller and leaves the slot reusable.
    try {
      this.initialize({ instanceIdentifier: key });
    } catch {}
  }
  get(identifier) {
    const key = this.#key(identifier);
    const service = this.#services.get(key);
    if (service) return (service.promise ??= Promise.resolve(service.value));
    let request = this.#requests.get(key);
    if (!request) {
      request = pending();
      this.#requests.set(key, request);
      if (this.#component && this.#component.instantiationMode !== "EXPLICIT")
        this.#tryCreate(key);
    }
    return request.promise;
  }
  getImmediate(options) {
    const key =
      options?.identifier === undefined
        ? DEFAULT
        : this.#key(options.identifier);
    const service = this.#services.get(key);
    if (service) return service.value;
    return this.#activate(key, options?.optional);
  }
  #activate(key, optional) {
    if (this.#component && this.#component.instantiationMode !== "EXPLICIT") {
      try {
        return this.initialize({ instanceIdentifier: key });
      } catch (error) {
        if (!optional) throw error;
      }
    }
    if (optional) return null;
    throw Error("Service " + this.name + " is not available");
  }
  isInitialized(id) {
    return this.#services.has(this.#key(id));
  }
  getOptions(id) {
    return this.#services.get(this.#key(id))?.options ?? {};
  }
  clearInstance(id) {
    this.#services.delete(this.#key(id));
  }
  initialize({ instanceIdentifier, options = {} } = {}) {
    const c = this.#component;
    if (!c)
      throw Error("Component " + this.name + " has not been registered yet");
    const key = this.#key(instanceIdentifier);
    if (this.#services.has(key))
      throw Error(this.name + "(" + key + ") has already been initialized");
    if (this.#building.includes(key))
      throw Error("Circular initialization of " + this.name + "(" + key + ")");
    let value;
    this.#building.push(key);
    try {
      value = c.instanceFactory(this.#container, {
        instanceIdentifier: key === DEFAULT ? undefined : key,
        options,
      });
    } catch (error) {
      this.#requests.get(key)?.reject(error);
      this.#requests.delete(key);
      throw error;
    } finally {
      this.#building.pop();
    }
    const waiter = this.#requests.get(key);
    this.#requests.delete(key);
    this.#services.set(key, { value, options, promise: waiter?.promise });
    waiter?.resolve(value);
    const callbacks = this.#subscriptions?.get(key);
    if (callbacks)
      for (const callback of [...callbacks])
        if (callbacks.has(callback)) notify(callback, value, key);
    if (c.onInstanceCreated)
      notify(c.onInstanceCreated, this.#container, key, value);
    return value;
  }
  onInit(callback, identifier) {
    const key = this.#key(identifier);
    this.#subscriptions ??= new Map();
    let group = this.#subscriptions.get(key);
    if (!group) {
      group = new Set();
      this.#subscriptions.set(key, group);
    }
    group.add(callback);
    const service = this.#services.get(key);
    if (service) callback(service.value, key);
    return () => {
      const current = this.#key(identifier);
      const entries = this.#subscriptions.get(current);
      if (entries?.delete(callback) && !entries.size)
        this.#subscriptions.delete(current);
    };
  }
  async delete() {
    const services = [...this.#services.values()];
    const work = [];
    for (const { value } of services)
      if (typeof value?.INTERNAL?.delete === "function")
        work.push(value.INTERNAL.delete());
    for (const { value } of services)
      if (typeof value?._delete === "function") work.push(value._delete());
    await Promise.all(work);
  }
}
module.exports = { Component, ComponentContainer, Provider };
