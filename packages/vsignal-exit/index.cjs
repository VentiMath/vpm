'use strict';
const {signals} = require('./signals.cjs');
const host = globalThis.process;
const usable = host && typeof host.pid === 'number' && ['on', 'removeListener', 'listeners', 'emit', 'reallyExit', 'kill'].every(key => typeof host[key] === 'function');
const ownerKey = Symbol.for('vpm.signal-exit controller');
// The shared hub's field names are the interoperability protocol of signal-exit
// 4. Sharing it lets installed upstream copies and VPM agree on handled signals.
function sharedHub() {
  const key = Symbol.for('signal-exit emitter');
  if (globalThis[key]) return globalThis[key];
  const hub = {
    count: 0,
    emitted: {exit:false, afterExit:false},
    listeners: {exit:[], afterExit:[]},
    on(phase, fn) { this.listeners[phase].push(fn); },
    removeListener(phase, fn) {
      const list = this.listeners[phase], index = list.indexOf(fn);
      if (index >= 0) list.splice(index, 1);
    },
    emit(phase, code, signal) {
      if (this.emitted[phase]) return false;
      this.emitted[phase] = true;
      let handled = false;
      // A callback removing itself must not skip the following cleanup.
      for (const fn of this.listeners[phase].slice()) if (fn(code, signal) === true) handled = true;
      if (phase === 'exit' && this.emit('afterExit', code, signal)) handled = true;
      return handled;
    },
  };
  Object.defineProperty(globalThis, key, {value:hub});
  return hub;
}
function controller() {
  const hub = sharedHub();
  let active = false, instrumentation;
  // Bun's natural termination emits native exit listeners without calling the
  // replaceable process.emit method. Its explicit exit still uses reallyExit.
  const nativeExit = host.versions?.bun ? code => hub.emit('exit', typeof code === 'number' ? code : host.exitCode, null) : null;
  const lastNativeExit = () => { host.removeListener('exit', nativeExit); host.on('exit', nativeExit); };
  const attached = new Map();
  function unload() {
    if (!active) return;
    active = false;
    for (const [signal, listener] of attached) host.removeListener(signal, listener);
    attached.clear();
    if (nativeExit) { host.removeListener('beforeExit', lastNativeExit); host.removeListener('exit', nativeExit); }
    instrumentation.active = false;
    if (host.emit === instrumentation.emit) host.emit = instrumentation.previousEmit;
    if (host.reallyExit === instrumentation.reallyExit) host.reallyExit = instrumentation.previousExit;
    hub.count--;
  }
  function load() {
    if (active) return;
    const layer = {previousEmit:host.emit, previousExit:host.reallyExit, active:true};
    layer.emit = function(event, ...args) {
      if (!layer.active || event !== 'exit') return layer.previousEmit.call(host, event, ...args);
      if (typeof args[0] === 'number') host.exitCode = args[0];
      const result = layer.previousEmit.call(host, event, ...args);
      hub.emit('exit', host.exitCode, null);
      return result;
    };
    layer.reallyExit = function(code) {
      if (!layer.active) return layer.previousExit.call(host, code);
      host.exitCode = code || 0;
      hub.emit('exit', host.exitCode, null);
      return layer.previousExit.call(host, host.exitCode);
    };
    instrumentation = layer;
    active = true; hub.count++;
    for (const signal of signals) {
      const listener = () => {
        const legacyCount = host.__signal_exit_emitter__?.count || 0;
        if (host.listeners(signal).length !== hub.count + legacyCount) return;
        unload();
        if (!hub.emit('exit', null, signal)) host.kill(host.pid, signal === 'SIGHUP' && host.platform === 'win32' ? 'SIGINT' : signal);
      };
      try { host.on(signal, listener); attached.set(signal, listener); } catch {}
    }
    host.emit = layer.emit; host.reallyExit = layer.reallyExit;
    if (nativeExit) { host.on('exit', nativeExit); host.on('beforeExit', lastNativeExit); }
  }
  function onExit(callback, options) {
    if (typeof callback !== 'function') throw new TypeError('Exit callback must be a function');
    load();
    const phase = options?.alwaysLast ? 'afterExit' : 'exit';
    // Each registration has its own removal identity, even for duplicate callbacks.
    const listener = (code, signal) => callback(code, signal);
    hub.on(phase, listener);
    let removed = false;
    return () => {
      if (removed) return;
      removed = true;
      hub.removeListener(phase, listener);
      if (!hub.listeners.exit.length && !hub.listeners.afterExit.length) unload();
    };
  }
  return {onExit, load, unload};
}
let api;
if (!usable) api = require('./browser.cjs');
else {
  api = globalThis[ownerKey];
  if (!api) { api = controller(); Object.defineProperty(globalThis, ownerKey, {value:api}); }
}
// Ionic still calls the version-3 default function; current callers use onExit.
module.exports = Object.assign(api.onExit, api, {signals});
