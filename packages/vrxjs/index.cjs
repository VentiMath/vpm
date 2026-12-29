"use strict";
// Finalizers added after a synchronous terminal signal run immediately. Linking
// a subscriber before calling its producer also makes early cancellation visible
// to iterable sources during their first emission.
function finish(task) {
  if (typeof task === "function") task();
  else task.unsubscribe();
}
class UnsubscriptionError extends Error {
  constructor(errors) {
    super("One or more subscription cleanups failed");
    this.name = "UnsubscriptionError";
    this.errors = errors;
  }
}
class Subscription {
  closed = false;
  constructor(teardown) {
    this.first = teardown;
  }
  add(task) {
    if (!task || task === this) return;
    if (this.closed) {
      finish(task);
      return;
    }
    if (task instanceof Subscription) {
      if (task.closed) return;
      (task.parents ??= new Set()).add(this);
    }
    (this.tasks ??= new Set()).add(task);
  }
  remove(task) {
    this.tasks?.delete(task);
    if (task instanceof Subscription) task.parents?.delete(this);
  }
  unsubscribe() {
    if (this.closed) return;
    this.closed = true;
    if (this.parents) for (const parent of this.parents) parent.remove(this);
    const first = this.first,
      tasks = this.tasks;
    this.tasks = this.parents = this.first = undefined;
    const errors = [];
    function close(task) {
      try {
        finish(task);
      } catch (e) {
        if (e instanceof UnsubscriptionError) errors.push(...e.errors);
        else errors.push(e);
      }
    }
    if (first) close(first);
    if (tasks) for (const task of tasks) close(task);
    if (errors.length) throw new UnsubscriptionError(errors);
  }
}
function report(e) {
  setTimeout(() => {
    throw e;
  }, 0);
}
class Subscriber extends Subscription {
  stopped = false;
  constructor(observer) {
    super();
    this.observer = observer;
  }
  next(value) {
    if (this.closed || this.stopped) return;
    try {
      this.observer.next?.(value);
    } catch (e) {
      report(e);
    }
  }
  error(e) {
    this.end(true, e);
  }
  complete() {
    this.end(false);
  }
  end(failed, e) {
    if (this.closed || this.stopped) return;
    this.stopped = true;
    try {
      if (!failed) this.observer.complete?.();
      else if (this.observer.error) this.observer.error(e);
      else report(e);
    } catch (err) {
      report(err);
    } finally {
      this.unsubscribe();
    }
  }
  unsubscribe() {
    this.observer = null;
    super.unsubscribe();
  }
}
function pipe(...steps) {
  return (input) => steps.reduce((v, f) => f(v), input);
}
class Observable {
  constructor(producer) {
    this.producer = producer;
  }
  subscribe(observer, error, complete) {
    const sink =
      observer instanceof Subscriber
        ? observer
        : new Subscriber(
            typeof observer === "function" || !observer
              ? { next: observer, error, complete }
              : observer,
          );
    if (!sink.closed) {
      try {
        sink.add(this.producer?.(sink));
      } catch (e) {
        sink.error(e);
      }
    }
    return sink;
  }
  pipe(...steps) {
    return steps.reduce((v, f) => f(v), this);
  }
}
class Subject extends Observable {
  closed = false;
  isStopped = false;
  hasError = false;
  thrownError = null;
  constructor() {
    super((sink) => {
      this.assertOpen();
      if (this.hasError) {
        sink.error(this.thrownError);
        return;
      }
      if (this.isStopped) {
        sink.complete();
        return;
      }
      this.listeners.add(sink);
      this.snapshot = undefined;
      return () => {
        this.listeners.delete(sink);
        this.snapshot = undefined;
      };
    });
    this.listeners = new Set();
  }
  assertOpen() {
    if (this.closed) throw new Error("object unsubscribed");
  }
  get observed() {
    return this.listeners.size !== 0;
  }
  get observers() {
    return Array.from(this.listeners);
  }
  asObservable() {
    return new Observable((s) => this.subscribe(s));
  }
  next(value) {
    this.assertOpen();
    if (this.isStopped) return;
    // Snapshot changes only on subscription churn. A nested next takes a fresh
    // snapshot if a listener subscribed while its parent was dispatching.
    const current = (this.snapshot ??= Array.from(this.listeners));
    for (const sink of current) sink.next(value);
  }
  error(e) {
    this.end(true, e);
  }
  complete() {
    this.end(false);
  }
  end(failed, e) {
    this.assertOpen();
    if (this.isStopped) return;
    this.isStopped = true;
    if (failed) {
      this.hasError = true;
      this.thrownError = e;
    }
    for (const sink of this.listeners)
      if (failed) sink.error(e);
      else sink.complete();
  }
  unsubscribe() {
    this.isStopped = this.closed = true;
    this.listeners.clear();
    this.snapshot = undefined;
  }
}
function of(...items) {
  return from(items);
}
function from(input) {
  if (input instanceof Observable) return input;
  if (input == null) throw new TypeError("Expected an observable input");
  if (typeof input.then === "function")
    return new Observable((out) => {
      Promise.resolve(input)
        .then(
          (v) => {
            out.next(v);
            out.complete();
          },
          (err) => out.error(err),
        )
        .catch(report);
    });
  if (
    typeof input[Symbol.iterator] === "function" ||
    (typeof input.length === "number" && typeof input !== "function")
  ) {
    return new Observable((out) => {
      if (typeof input.length === "number") {
        for (let i = 0; !out.closed && i < input.length; i++)
          out.next(input[i]);
      } else
        for (const v of input) {
          out.next(v);
          if (out.closed) return;
        }
      out.complete();
    });
  }
  throw new TypeError("Expected an observable, iterable or promise");
}
// Attach before subscribing, even when the inner source emits synchronously.
function connect(source, out, next, complete = () => out.complete()) {
  const child = new Subscriber({
    next(value) {
      try {
        next(value);
      } catch (e) {
        out.error(e);
      }
    },
    error: (e) => out.error(e),
    complete,
  });
  out.add(child);
  source.subscribe(child);
}
function map(project) {
  return (source) =>
    new Observable((out) => {
      let i = 0;
      connect(source, out, (x) => out.next(project(x, i++)));
    });
}
function filter(predicate) {
  return (source) =>
    new Observable((out) => {
      let i = 0;
      connect(source, out, (x) => {
        if (predicate(x, i++)) out.next(x);
      });
    });
}
function takeUntil(notifier) {
  return (source) =>
    new Observable((out) => {
      connect(
        from(notifier),
        out,
        () => out.complete(),
        () => {},
      );
      if (!out.closed) source.subscribe(out);
    });
}
function mergeMap(project, concurrent = Infinity) {
  if (!(concurrent > 0)) throw new RangeError("Expected positive concurrency");
  return (source) =>
    new Observable((out) => {
      let active = 0,
        index = 0,
        done = false,
        draining = false;
      const queue = [];
      function drain() {
        if (draining || out.closed) return;
        draining = true;
        try {
          while (!out.closed && queue.length && active < concurrent)
            start(queue.shift());
          if (done && !active && !queue.length) out.complete();
        } catch (e) {
          out.error(e);
        } finally {
          draining = false;
        }
      }
      function start(value) {
        active++;
        const input = project(value, index++);
        // A compiler buffer yields zero, one or many packets synchronously.
        // Respect cancellation even when it occurs halfway through a chunk.
        if (Array.isArray(input)) {
          for (let i = 0; !out.closed && i < input.length; i++)
            out.next(input[i]);
          active--;
          if (queue.length) drain();
          return;
        }
        connect(
          from(input),
          out,
          (v) => out.next(v),
          () => {
            active--;
            drain();
          },
        );
      }
      connect(
        source,
        out,
        (x) => {
          if (active < concurrent) start(x);
          else queue.push(x);
        },
        () => {
          done = true;
          drain();
        },
      );
    });
}
module.exports = {
  Observable,
  Subject,
  Subscription,
  UnsubscriptionError,
  of,
  from,
  map,
  filter,
  takeUntil,
  mergeMap,
  pipe,
};
