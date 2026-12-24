"use strict";

// Registration views share a hook's storage, but have their own defaults.
function view(hook, defaults) {
  const merge = (spec) => ({
    ...defaults,
    ...(typeof spec === "string" ? { name: spec } : spec),
  });
  return {
    name: hook.name,
    isUsed: () => hook.isUsed(),
    tap: (spec, fn) => hook.tap(merge(spec), fn),
    tapAsync: (spec, fn) => hook.tapAsync(merge(spec), fn),
    tapPromise: (spec, fn) => hook.tapPromise(merge(spec), fn),
    withOptions: (more) => view(hook, { ...defaults, ...more }),
  };
}

class Registry {
  constructor(args = [], name) {
    this.name = name;
    this.taps = [];
    this.width = args.length;
    this.callbackPair = this.width === 2;
    this.shared = false;
  }
  isUsed() {
    return this.taps.length !== 0;
  }
  withOptions(defaults) {
    return view(this, defaults);
  }
  tap(spec, fn) {
    this.add("sync", spec, fn);
  }
  tapAsync(spec, fn) {
    this.add("async", spec, fn);
  }
  tapPromise(spec, fn) {
    this.add("promise", spec, fn);
  }
  add(type, spec, fn) {
    const options = typeof spec === "string" ? { name: spec.trim() } : spec;
    if (
      !options ||
      typeof options.name !== "string" ||
      !options.name.trim() ||
      typeof fn !== "function"
    )
      throw new TypeError("Expected a named tap and a function");
    if (options.context) throw new TypeError("Tap contexts are unsupported");
    if (type !== "async") this.callbackPair = false;
    const tap = { ...options, type, fn };
    // No copying on a read. Reentrant changes become visible to the next call.
    if (this.shared) {
      this.taps = this.taps.slice();
      this.shared = false;
    }
    const taps = this.taps;
    const pending =
      tap.before === undefined ? null : new Set([].concat(tap.before));
    const stage = tap.stage ?? 0;
    let slot = taps.length;
    while (slot) {
      const previous = taps[slot - 1];
      if (pending?.size) pending.delete(previous.name);
      else if ((previous.stage ?? 0) <= stage) break;
      --slot;
    }
    taps.splice(slot, 0, tap);
  }
  snapshot() {
    this.shared = true;
    return this.taps;
  }
  promise(...args) {
    return new Promise((resolve, reject) =>
      this.callAsync(...args, (err, value) =>
        err ? reject(err) : resolve(value),
      ),
    );
  }
}
class SyncHook extends Registry {
  tapAsync() {
    throw new TypeError("SyncHook cannot accept an asynchronous tap");
  }
  tapPromise() {
    throw new TypeError("SyncHook cannot accept a promise tap");
  }
  call(...args) {
    const taps = this.snapshot();
    if (args.length !== this.width) args.length = this.width;
    for (let i = 0; i < taps.length; i++) {
      const fn = taps[i].fn;
      fn(...args);
    }
  }
  callAsync(...args) {
    const done = args.pop();
    try {
      this.call(...args);
    } catch (error) {
      return done(error);
    }
    done(null);
  }
}

// The resolver passes (request, context) to each callback tap. Forward
// both directly instead of rebuilding a spread argument list at every stage.
function dispatchPair(taps, i, bail, request, context, done) {
  if (i === taps.length) {
    done(null);
    return;
  }
  const fn = taps[i].fn;
  let used = false;
  try {
    fn(request, context, (error, value) => {
      if (used) return;
      used = true;
      if (error) done(error);
      else if (bail && value !== undefined) done(null, value);
      else dispatchPair(taps, i + 1, bail, request, context, done);
    });
  } catch (error) {
    if (used) throw error;
    used = true;
    done(error);
  }
}

class AsyncSeriesHook extends Registry {
  callAsync(request, context, done) {
    if (
      this.callbackPair &&
      arguments.length === 3 &&
      typeof done === "function"
    ) {
      dispatchPair(
        this.snapshot(),
        0,
        this instanceof AsyncSeriesBailHook,
        request,
        context,
        done,
      );
    } else this.series(...arguments);
  }
  series(...args) {
    const done = args.pop();
    if (typeof done !== "function")
      throw new TypeError("Expected a completion callback");
    const taps = this.snapshot();
    if (taps.length === 0) {
      done(null);
      return;
    }
    if (args.length !== this.width) args.length = this.width;
    const bail = this instanceof AsyncSeriesBailHook;
    let index = 0;
    // Walk synchronous taps in a loop. An async tap owns just one continuation.
    function step() {
      while (index < taps.length) {
        const { type, fn } = taps[index++];
        if (type === "sync") {
          let value;
          try {
            value = fn(...args);
          } catch (error) {
            done(error);
            return;
          }
          if (bail && value !== undefined) {
            done(null, value);
            return;
          }
          continue;
        }
        let used = false;
        function next(error, value) {
          if (used) return;
          used = true;
          if (error) done(error);
          else if (bail && value !== undefined) done(null, value);
          else step();
        }
        try {
          if (type === "async") fn(...args, next);
          else {
            const pending = fn(...args);
            if (typeof pending?.then !== "function")
              throw new TypeError("Promise tap must return a thenable");
            pending.then(
              (value) => next(null, value),
              (error) => next(error || new Error("Promise tap rejected")),
            );
          }
        } catch (error) {
          if (used) throw error;
          next(error);
        }
        return;
      }
      done(null);
    }
    step();
  }
}
class AsyncSeriesBailHook extends AsyncSeriesHook {}
module.exports = { SyncHook, AsyncSeriesHook, AsyncSeriesBailHook };
