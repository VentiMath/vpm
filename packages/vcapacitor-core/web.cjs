"use strict";
const ExceptionCode = Object.freeze({
  Unimplemented: "UNIMPLEMENTED",
  Unavailable: "UNAVAILABLE",
});
class CapacitorException extends Error {
  constructor(message, code, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

class WebPlugin {
  #active = new Map();
  #retained = new Map();
  #bindings = new Map();

  async addListener(event, listener) {
    const group = this.#active.get(event) ?? new Set();
    const subscription = { listener };
    if (!group.size) {
      this.#bindings.get(event)?.attach();
      this.#active.set(event, group);
    }
    group.add(subscription);
    const remove = async () => {
      if (
        group.delete(subscription) &&
        !group.size &&
        group === this.#active.get(event)
      ) {
        this.#active.delete(event);
        this.#bindings.get(event)?.detach();
      }
    };
    const queued = this.#retained.get(event);
    if (queued) {
      this.#retained.delete(event);
      try {
        for (const data of queued) listener(data);
      } catch (error) {
        await remove();
        throw error;
      }
    }
    return { remove };
  }

  async removeAllListeners() {
    for (const event of this.#active.keys())
      this.#bindings.get(event)?.detach();
    this.#active.clear();
  }

  notifyListeners(event, data, retainUntilConsumed = false) {
    const group = this.#active.get(event);
    if (group) {
      for (const entry of Array.from(group)) entry.listener(data);
    } else if (retainUntilConsumed) {
      const queue = this.#retained.get(event) ?? [];
      queue.push(data);
      this.#retained.set(event, queue);
    }
  }

  hasListeners(event) {
    return this.#active.has(event);
  }

  registerWindowListener(name, event) {
    this.#bindings.get(event)?.detach();
    const dispatch = (value) => this.notifyListeners(event, value);
    let target;
    const binding = {
      attach() {
        target = globalThis.window;
        target?.addEventListener(name, dispatch);
      },
      detach() {
        target?.removeEventListener(name, dispatch);
        target = undefined;
      },
    };
    this.#bindings.set(event, binding);
    if (this.hasListeners(event)) binding.attach();
  }
  unimplemented(message = "not implemented") {
    return new CapacitorException(message, ExceptionCode.Unimplemented);
  }
  unavailable(message = "not available") {
    return new CapacitorException(message, ExceptionCode.Unavailable);
  }
}
module.exports = { WebPlugin, CapacitorException, ExceptionCode };
