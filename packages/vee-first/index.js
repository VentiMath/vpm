'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.

// One coordinator owns a flat registration ledger. Settling detaches that ledger
// before touching an emitter: removal hooks can synchronously dispatch again.
class Race {
  constructor(entries, callback) {
    this.entries = entries;
    this.callback = callback;
    this.attached = 0;
    this.closed = false;
  }

  stop() {
    if (this.closed) return;
    this.closed = true;
    const entries = this.entries, end = this.attached;
    this.entries = this.callback = null;
    this.attached = 0;
    let failed = false, failure;
    for (let i = 0; i < end; i += 3) {
      try { entries[i].removeListener(entries[i + 1], entries[i + 2]); }
      catch (error) { if (!failed) { failed = true; failure = error; } }
    }
    if (failed) throw failure;
  }

  win(emitter, event, args) {
    if (this.closed) return;
    const callback = this.callback;
    this.stop();
    if (!callback) throw new TypeError('a listener must be set before an event is emitted');
    callback.call(null, event === 'error' ? args[0] : null, emitter, event, args);
  }
}

function receiver(race, emitter, event) {
  return (...args) => race.win(emitter, event, args);
}

module.exports = function first(sources, callback) {
  if (!Array.isArray(sources)) throw new TypeError('sources must be an array of [emitter, ...events] tuples');
  if (callback !== undefined && typeof callback !== 'function') throw new TypeError('listener must be a function');
  const entries = [];
  // Snapshot and validate the entire plan before observable registration begins.
  for (const source of sources) {
    if (!Array.isArray(source) || source.length < 2) throw new TypeError('each source must be [emitter, ...events]');
    const emitter = source[0];
    if (!emitter || typeof emitter.on !== 'function' || typeof emitter.removeListener !== 'function') {
      throw new TypeError('each emitter must provide on() and removeListener()');
    }
    for (let i = 1; i < source.length; i++) {
      const name = source[i];
      if (typeof name !== 'string' && typeof name !== 'symbol') throw new TypeError('event names must be strings or symbols');
      entries.push(emitter, name, null);
    }
  }
  const race = new Race(entries, callback);
  const handle = listener => {
    if (typeof listener !== 'function') throw new TypeError('listener must be a function');
    if (!race.closed) race.callback = listener;
  };
  handle.cancel = () => race.stop();
  let installing = -1;
  try {
    for (let i = 0; i < entries.length; i += 3) {
      const emitter = entries[i], name = entries[i + 1];
      const listener = entries[i + 2] = receiver(race, emitter, name);
      race.attached = i + 3;
      installing = i;
      emitter.on(name, listener);
      if (race.closed) {
        // Node's newListener fires before insertion. A winner in that hook
        // cannot remove the listener that on() has yet to insert.
        emitter.removeListener(name, listener);
        break;
      }
    }
  } catch (error) {
    // An overridden on() can insert after a reentrant winner, then throw.
    // That late registration was not present when the ledger was detached.
    if (race.closed && installing >= 0) {
      try { entries[installing].removeListener(entries[installing + 1], entries[installing + 2]); } catch {}
    } else {
      try { race.stop(); } catch { /* Preserve the registration/callback failure. */ }
    }
    throw error;
  }
  return handle;
};
