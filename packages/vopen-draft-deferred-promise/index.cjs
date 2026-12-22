"use strict";
class DeferredPromise extends Promise {
  static get [Symbol.species]() {
    return Promise;
  }
  #state = "pending";
  #reason;
  get state() {
    return this.#state;
  }
  get rejectionReason() {
    return this.#reason;
  }
  constructor(start) {
    let accept, fail;
    super((resolve, reject) => {
      accept = resolve;
      fail = reject;
    });
    let locked = false;
    const reject = (reason) => {
      this.#reason = reason;
      queueMicrotask(() => {
        this.#state = "rejected";
      });
      fail(reason);
    };
    this.reject = (reason) => {
      if (!locked) {
        locked = true;
        reject(reason);
      }
    };
    this.resolve = (value) => {
      if (locked) return;
      locked = true;
      if (value === this)
        return reject(new TypeError("A promise cannot resolve itself"));
      if (
        value != null &&
        (typeof value === "object" || typeof value === "function")
      ) {
        // Let the engine read then exactly once, even for user-defined accessors.
        accept(value);
        super.then(
          () => {
            this.#state = "fulfilled";
          },
          (reason) => {
            this.#state = "rejected";
            this.#reason = reason;
          },
        );
      } else {
        queueMicrotask(() => {
          this.#state = "fulfilled";
        });
        accept(value);
      }
    };
    if (start)
      try {
        start(this.resolve, this.reject);
      } catch (error) {
        this.reject(error);
      }
  }
}
module.exports = { DeferredPromise };
