"use strict";

class Pend {
  pending = 0;
  error = null;
  #limit = Infinity;
  #front = null;
  #back = null;
  #draining = false;
  #waiters = null;

  get max() {
    return this.#limit;
  }
  set max(value) {
    if (value !== Infinity && (!Number.isSafeInteger(value) || value < 1))
      throw new RangeError("max must be a positive integer or Infinity");
    this.#limit = value;
    if (this.#front && this.pending < value) this.#drain();
  }

  go(task) {
    if (typeof task !== "function") throw new TypeError("Expected a task");
    if (this.pending < this.#limit && !this.#front && !this.#draining) {
      this.#start(task);
      return;
    }
    const link = { task, next: null };
    if (this.#back) this.#back.next = link;
    else this.#front = link;
    this.#back = link;
  }

  // Manual holds represent work already in progress, even at capacity.
  hold() {
    return this.#start();
  }

  wait(listener) {
    if (typeof listener !== "function")
      throw new TypeError("Expected a callback");
    if (this.pending === 0 && !this.#front) listener(this.error);
    else (this.#waiters ??= []).push(listener);
  }

  #start(task) {
    this.pending++;
    let live = true;
    const done = (error) => {
      if (!live) throw new Error("callback called twice");
      live = false;
      this.pending--;
      this.error ||= error;
      if (this.#front) this.#drain();
      else if (this.pending === 0 && this.#waiters) this.#notify();
    };
    if (!task) return done;
    try {
      task(done);
    } catch (error) {
      // A throw after completion must not retire the next task's slot.
      if (live) {
        try {
          done(error);
        } catch (cleanupError) {
          throw new AggregateError(
            [error, cleanupError],
            "Task and queue cleanup failed",
          );
        }
      }
      throw error;
    }
  }

  #drain() {
    if (this.#draining) return;
    this.#draining = true;
    let failures;
    try {
      // Synchronous completions return to this loop. Asynchronous ones
      // start a fresh drain only after a slot becomes available.
      while (this.#front && this.pending < this.#limit) {
        const { task, next } = this.#front;
        this.#front = next;
        if (!next) this.#back = null;
        try {
          this.#start(task);
        } catch (err) {
          (failures ??= []).push(err);
        }
      }
    } finally {
      this.#draining = false;
    }
    if (failures) propagate(failures);
  }

  #notify() {
    const listeners = this.#waiters;
    this.#waiters = null;
    const error = this.error;
    let failures;
    for (const listener of listeners) {
      try {
        listener(error);
      } catch (err) {
        (failures ??= []).push(err);
      }
    }
    if (failures) propagate(failures);
  }
}

function propagate(errors) {
  if (errors.length === 1) throw errors[0];
  throw new AggregateError(errors, "Multiple queue callbacks failed");
}
module.exports = Pend;
