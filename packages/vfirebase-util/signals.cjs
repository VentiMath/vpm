"use strict";

class Deferred {
  constructor() {
    this.promise = new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
    });
  }
  wrapCallback(callback) {
    if (callback) this.promise.catch(() => {});
    return (error, result) => {
      if (error) this.reject(error);
      else this.resolve(result);
      if (callback) {
        if (callback.length === 1) callback(error);
        else callback(error, result);
      }
    };
  }
}

function async(fn, onError = console.error) {
  return function (...args) {
    queueMicrotask(() => {
      try {
        fn.apply(this, args);
      } catch (error) {
        onError(error);
      }
    });
  };
}

// The event queue snapshots membership at emission. Each pending delivery
// still checks for cancellation when it actually runs.
function createSubscribe(start, onEmpty) {
  const listeners = new Set();
  let terminal;
  function deliver(entry, event) {
    queueMicrotask(() => {
      if (!entry.active) return;
      if (event.kind !== "next") entry.active = false;
      try {
        const fn = entry.sink[event.kind];
        if (fn) fn.call(entry.sink, ...event.args);
      } catch (error) {
        console.error(error);
      }
    });
  }
  function emit(kind, ...args) {
    if (terminal) return;
    const event = { kind, args };
    if (kind !== "next") terminal = event;
    for (const entry of listeners) deliver(entry, event);
    if (terminal) listeners.clear();
  }
  const source = {
    next: (value) => emit("next", value),
    error: (reason) => emit("error", reason),
    complete: () => emit("complete"),
  };
  Promise.resolve()
    .then(() => start(source))
    .catch(source.error);
  return (observer, error, complete) => {
    const sink =
      observer && typeof observer === "object"
        ? observer
        : { next: observer, error, complete };
    if (
      ![sink.next, sink.error, sink.complete].some(
        (fn) => typeof fn === "function",
      )
    )
      throw new TypeError("Expected an observer");
    const entry = { active: true, sink };
    if (terminal) deliver(entry, terminal);
    else listeners.add(entry);
    return () => {
      entry.active = false;
      if (listeners.delete(entry) && !listeners.size) onEmpty?.(source);
    };
  };
}

function promiseWithTimeout(work, ms = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject("timeout!"), ms);
    Promise.resolve(work).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
const RANDOM_FACTOR = 0.5,
  MAX_VALUE_MILLIS = 14400000;
function calculateBackoffMillis(attempt, interval = 1000, factor = 2) {
  const base = interval * factor ** attempt;
  return Math.min(
    MAX_VALUE_MILLIS,
    Math.round(base * (1 + RANDOM_FACTOR * (2 * Math.random() - 1))),
  );
}
module.exports = {
  Deferred,
  async,
  createSubscribe,
  promiseWithTimeout,
  calculateBackoffMillis,
  RANDOM_FACTOR,
  MAX_VALUE_MILLIS,
};
