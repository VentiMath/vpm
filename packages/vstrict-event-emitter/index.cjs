"use strict";
class MemoryLeakError extends Error {
  constructor(event, count) {
    super(String(event) + " has " + count + " listeners");
    this.name = "MemoryLeakError";
  }
}
class Emitter {
  static defaultMaxListeners = 10;
  static listenerCount(target, key) {
    return target.listenerCount(key);
  }
  #registry = new Map();
  #limit = Emitter.defaultMaxListeners;
  #warned = false;
  #once = new WeakMap();
  getMaxListeners() {
    return this.#limit;
  }
  setMaxListeners(n) {
    this.#limit = n;
    return this;
  }
  eventNames() {
    return Array.from(this.#registry.keys());
  }
  listenerCount(key) {
    return this.#registry.get(key)?.length ?? 0;
  }
  rawListeners(key) {
    return this.#registry.get(key)?.slice() ?? [];
  }
  listeners(key) {
    return this.rawListeners(key);
  }
  emit(key, ...args) {
    const handlers = this.#registry.get(key);
    if (!handlers) return false;
    for (const fn of handlers) Reflect.apply(fn, this, args);
    return true;
  }
  #add(key, fn, front, once) {
    if (typeof fn !== "function")
      throw new TypeError("Expected an event listener");
    this.emit("newListener", key, fn);
    let handler = fn;
    if (once) {
      let fired = false;
      handler = (...args) => {
        if (fired) return;
        fired = true;
        this.off(key, handler);
        return Reflect.apply(fn, this, args);
      };
      this.#once.set(handler, fn);
    }
    const list = this.#registry.get(key);
    const next = !list
      ? [handler]
      : front
        ? [handler, ...list]
        : [...list, handler];
    this.#registry.set(key, next);
    if (this.#limit > 0 && next.length > this.#limit && !this.#warned) {
      this.#warned = true;
      globalThis.console?.warn(new MemoryLeakError(key, next.length));
    }
    return this;
  }
  on(key, fn) {
    return this.#add(key, fn, false, false);
  }
  addListener(key, fn) {
    return this.on(key, fn);
  }
  prependListener(key, fn) {
    return this.#add(key, fn, true, false);
  }
  once(key, fn) {
    return this.#add(key, fn, false, true);
  }
  prependOnceListener(key, fn) {
    return this.#add(key, fn, true, true);
  }
  off(key, fn) {
    const list = this.#registry.get(key);
    if (!list) return this;
    const index = list.findIndex((h) => h === fn || this.#once.get(h) === fn);
    if (index < 0) return this;
    if (list.length === 1) this.#registry.delete(key);
    else this.#registry.set(key, list.toSpliced(index, 1));
    this.emit("removeListener", key, fn);
    return this;
  }
  removeListener(key, fn) {
    return this.off(key, fn);
  }
  removeAllListeners(key) {
    const entries =
      key === undefined
        ? [...this.#registry]
        : [[key, this.#registry.get(key)]];
    if (key === undefined) this.#registry.clear();
    else this.#registry.delete(key);
    for (const [name, list] of entries)
      if (list)
        for (const fn of list) {
          if (name !== "removeListener") this.emit("removeListener", name, fn);
        }
    return this;
  }
}
module.exports = { Emitter, MemoryLeakError };
