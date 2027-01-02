'use strict';

// Firestore and GAX can resolve different module instances. The protocol's
// shared keys let both see the application's own tracer and context manager.
const registry = Symbol.for('opentelemetry.js.api.1');
const spanKey = Symbol.for('OpenTelemetry Context Key SPAN');
const version = '1.10.0';
function lookup(slot) {
  const state = globalThis[registry];
  if (!state) return;
  if (state.version === version) return state[slot];
  const parts = /^1\.(\d+)\.\d+$/.exec(state.version);
  if (parts && Number(parts[1]) >= 10) return state[slot];
}
function install(slot, instance) {
  const state = globalThis[registry] ??= {version};
  if (state.version !== version || !instance || state[slot]) return false;
  state[slot] = instance;
  return true;
}
function remove(slot) {
  const state = globalThis[registry];
  if (state?.version === version) delete state[slot];
}

class Values {
  #entries;
  constructor(entries) { this.#entries = entries; }
  getValue(key) { return this.#entries.get(key); }
  setValue(key, value) { return new Values(new Map(this.#entries).set(key, value)); }
  deleteValue(key) {
    const entries = new Map(this.#entries);
    entries.delete(key);
    return new Values(entries);
  }
}
const ROOT_CONTEXT = new Values(new Map());
const context = {
  active: () => lookup('context')?.active() ?? ROOT_CONTEXT,
  with(ctx, fn, receiver, ...args) {
    const manager = lookup('context');
    return manager ? manager.with(ctx, fn, receiver, ...args) : Reflect.apply(fn, receiver, args);
  },
  bind(ctx, target) { return lookup('context')?.bind(ctx, target) ?? target; },
  setGlobalContextManager: manager => install('context', manager),
  disable() {
    const manager = lookup('context');
    if (globalThis[registry]?.version === version) {
      remove('context');
      manager?.disable();
    }
  },
};

function codes(...labels) {
  const result = {};
  labels.forEach((label, id) => { result[label] = id; result[id] = label; });
  return Object.freeze(result);
}
const SpanKind = codes('INTERNAL', 'SERVER', 'CLIENT', 'PRODUCER', 'CONSUMER');
const SpanStatusCode = codes('UNSET', 'OK', 'ERROR');
const TraceFlags = codes('NONE', 'SAMPLED');
const INVALID_TRACEID = '0'.repeat(32);
const INVALID_SPANID = '0'.repeat(16);
const INVALID_SPAN_CONTEXT = Object.freeze({traceId: INVALID_TRACEID, spanId: INVALID_SPANID, traceFlags: 0});
const isValidTraceId = id => typeof id === 'string' && id !== INVALID_TRACEID && /^[0-9a-f]{32}$/i.test(id);
const isValidSpanId = id => typeof id === 'string' && id !== INVALID_SPANID && /^[0-9a-f]{16}$/i.test(id);
const isSpanContextValid = sc => isValidTraceId(sc?.traceId) && isValidSpanId(sc.spanId);

class Unrecorded {
  constructor(value) { this.value = value; }
  spanContext() { return this.value; }
  isRecording() { return false; }
  end() {}
  recordException() {}
  setAttribute() { return this; }
  setAttributes() { return this; }
  addEvent() { return this; }
  addLink() { return this; }
  addLinks() { return this; }
  updateName() { return this; }
  setStatus() { return this; }
}
const getSpan = ctx => ctx.getValue(spanKey);
const getSpanContext = ctx => getSpan(ctx)?.spanContext();
const setSpan = (ctx, span) => ctx.setValue(spanKey, span);
const noop = {
  startSpan(name, options, parent = context.active()) {
    const sc = options?.root ? undefined : getSpanContext(parent);
    return new Unrecorded(isSpanContextValid(sc) ? sc : INVALID_SPAN_CONTEXT);
  },
  startActiveSpan(name, options, parent, action) {
    if (typeof options === 'function') { action = options; options = undefined; }
    else if (typeof parent === 'function') { action = parent; parent = undefined; }
    parent ??= context.active();
    const span = noop.startSpan(name, options, parent);
    return context.with(setSpan(parent, span), action, undefined, span);
  },
};

// Firestore keeps the tracer it obtained at construction. A late SDK
// registration must affect that tracer without retaining a disabled provider.
function getTracer(...scope) {
  let last, tracer;
  function live() {
    const provider = lookup('trace');
    if (!provider) return noop;
    if (provider !== last) {
      tracer = provider.getTracer(...scope);
      last = provider;
    }
    return tracer;
  }
  if (lookup('trace')) return live();
  return {
    startSpan(...args) { return live().startSpan(...args); },
    startActiveSpan(...args) { return live().startActiveSpan(...args); },
  };
}
const standby = {getTracer};
const trace = {
  getTracer, getSpan, getSpanContext, setSpan,
  getActiveSpan: () => getSpan(context.active()),
  deleteSpan: ctx => ctx.deleteValue(spanKey),
  wrapSpanContext: sc => new Unrecorded(sc),
  setSpanContext: (ctx, sc) => setSpan(ctx, new Unrecorded(sc)),
  getTracerProvider: () => lookup('trace') ?? standby,
  setGlobalTracerProvider: provider => provider !== standby && install('trace', provider),
  disable: () => remove('trace'),
};
module.exports = {
  context, trace, ROOT_CONTEXT, createContextKey: Symbol.for, SpanKind, SpanStatusCode,
  TraceFlags, INVALID_TRACEID, INVALID_SPANID, INVALID_SPAN_CONTEXT,
  isValidTraceId, isValidSpanId, isSpanContextValid,
};
