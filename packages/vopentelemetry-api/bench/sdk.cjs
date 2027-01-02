'use strict';
const path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const fixture = '../../scripts/otel-conformance/';
const cases = [];
function add(name, prepare) {
  cases.push({name, make: entry => prepare(require(entry)), validate: n => assert.equal(n, 42)});
}
add('request context / store and read', api => {
  const key = api.createContextKey('request');
  return () => api.ROOT_CONTEXT.setValue(key, 42).getValue(key);
});
add('Firestore / inactive tracer', api => {
  const tracer = api.trace.getTracerProvider().getTracer('firestore');
  return () => tracer.startActiveSpan('GetDocument', {attributes:{}}, span => {
    span.setAttribute('project','test'); span.end(); return span.isRecording() ? 0 : 42;
  });
});
add('GAX / recording call with nested attempt', api => {
  const {gax,dynamic,staticArgs} = require('../'+fixture+'consumers.cjs');
  const {TracerProvider} = require('../'+fixture+'node_modules/@opentelemetry/sdk-trace');
  const {AsyncLocalStorageContextManager} = require('../'+fixture+'node_modules/@opentelemetry/context-async-hooks');
  const provider = new TracerProvider();
  const manager = new AsyncLocalStorageContextManager().enable();
  assert(api.context.setGlobalContextManager(manager));
  assert(api.trace.setGlobalTracerProvider(provider));
  cleanup = async () => { api.trace.disable(); api.context.disable(); await provider.shutdown(); };
  const helper = gax(api);
  return () => helper.traceCall(dynamic,staticArgs,() => helper.traceAttempt(dynamic,staticArgs,() => 42));
});
let cleanup = async () => {};
require('../../../scripts/bench-process.cjs').run({
  root, cases, upstream: require.resolve('../'+fixture+'node_modules/api-current'),
  vpm: require.resolve('../sdk/index.cjs'),
  files:['bench/sdk.cjs','sdk/index.cjs',fixture+'package-lock.json',fixture+'consumers.cjs',
    '../../scripts/protobuf-conformance/package-lock.json'],
  cleanup: () => cleanup(),
}).catch(error => {console.error(error);process.exitCode=1;});
