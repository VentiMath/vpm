'use strict';
const assert = require('node:assert/strict');
const {AsyncLocalStorageContextManager} = require('@opentelemetry/context-async-hooks');
const {TracerProvider, InMemorySpanExporter, SimpleSpanProcessor} = require('@opentelemetry/sdk-trace');
const {gax, dynamic, staticArgs} = require('./consumers.cjs');
const current = require('api-current');
const previous = require('api-previous');
const api = require('../../packages/vopentelemetry-api/sdk/index.cjs');

async function run() {
  const registry = Symbol.for('opentelemetry.js.api.1');
  assert.equal(globalThis[registry]?.trace, undefined);
  for (const owner of [current, api]) {
    delete globalThis[registry];
    const early = api.trace.getTracerProvider().getTracer('firestore');
    assert.equal(early.startSpan('early').isRecording(), false);
    const exporter = new InMemorySpanExporter();
    const provider = new TracerProvider({spanProcessors:[new SimpleSpanProcessor({exporter})]});
    const manager = new AsyncLocalStorageContextManager().enable();
    try {
      assert(owner.context.setGlobalContextManager(manager));
      assert(owner.trace.setGlobalTracerProvider(provider));
      assert.equal(api.trace.setGlobalTracerProvider(provider), false);
      const helper = gax(api);
      await Promise.all([1,2,3].map(id => early.startActiveSpan('request'+id, async parent => {
        await new Promise(resolve => setImmediate(resolve));
        for (const peer of [api,current,previous]) assert.equal(peer.trace.getActiveSpan(), parent);
        const n = await helper.traceCall(dynamic,staticArgs,() =>
          helper.traceAttempt(dynamic,staticArgs,async () => id));
        assert.equal(n,id);
        parent.end();
      })));
      await provider.forceFlush();
      const spans = exporter.getFinishedSpans();
      assert.equal(spans.length,9);
      for (const parent of spans.filter(s => s.name.startsWith('request'))) {
        const chain = spans.filter(s => s.spanContext().traceId === parent.spanContext().traceId);
        assert.equal(chain.length,3);
        const logical = chain.find(s => s.name === 'FirestoreClient.GetDocument');
        assert.equal(logical.parentSpanContext.spanId, parent.spanContext().spanId);
        assert.equal(chain.find(s => s.name.includes('/')).parentSpanContext.spanId,logical.spanContext().spanId);
      }
    } finally {
      owner.trace.disable(); owner.context.disable(); manager.disable(); await provider.shutdown();
    }
    assert.equal(early.startSpan('after').isRecording(),false);
  }
  delete globalThis[registry];
  assert(previous.trace.setGlobalTracerProvider({getTracer:()=>({})}));
  assert.equal(api.trace.setGlobalTracerProvider({getTracer:()=>({})}),false);
  assert.equal(api.trace.getTracer('guard').startSpan('test').isRecording(),false);
  api.trace.disable();
  assert(globalThis[registry].trace);
  previous.trace.disable();
  console.log('SDK profile passed late provider registration, concurrent Firestore/GAX chains and registry boundaries');
}
run().catch(error => {console.error(error);process.exitCode=1;});
