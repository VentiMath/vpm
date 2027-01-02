'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const api = require('../sdk/index.cjs');
const {ROOT_CONTEXT: root, trace, context} = api;

test('context snapshots and callback receiver survive detached calls', async () => {
  const esm = await import('../sdk/index.mjs');
  assert.equal(esm.trace, trace);
  const key = esm.createContextKey('project');
  const next = root.setValue(key, 3);
  assert.equal(next.deleteValue(key).getValue(key), undefined);
  assert.equal(next.getValue(key), 3);
  assert.equal(root.getValue(key), undefined);
  const fn = function(n) {return this.id + n;};
  assert.equal(context.with(next, fn, {id: 7}, 3), 10);
  assert.equal(context.bind(next, fn), fn);
});
test('inactive tracers preserve valid remote spans unless starting a new root', () => {
  const tracer = trace.getTracerProvider().getTracer('firestore');
  const sc = {traceId:'d'.repeat(32),spanId:'A'.repeat(16),traceFlags:1,isRemote:true};
  const parent = trace.setSpanContext(root, sc);
  const read = span => span.setAttributes({}).addEvent('test').spanContext();
  assert.equal(tracer.startActiveSpan('get', {}, parent, read), sc);
  assert.equal(tracer.startActiveSpan('new', {root:true}, parent, read), api.INVALID_SPAN_CONTEXT);
  assert.equal(tracer.startActiveSpan('short', read), api.INVALID_SPAN_CONTEXT);
  assert.equal(tracer.startActiveSpan('options', {}, read), api.INVALID_SPAN_CONTEXT);
  for (const entry of [{traceId:api.INVALID_TRACEID},{spanId:api.INVALID_SPANID},{spanId:'0x01'},{traceId:3}]) {
    assert.equal(api.isSpanContextValid({...sc,...entry}), false);
  }
  assert.equal(trace.getSpan(trace.deleteSpan(parent)), undefined);
  assert.throws(() => tracer.startActiveSpan('throws', () => {throw Error('reject');}), /reject/);
});
