'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const first = require(process.env.VPM_FIRST_ENTRY || '..');

test('first event wins across emitters and preserves every payload', () => {
  const a = new EventEmitter();
  const b = new EventEmitter();
  const payload = { ok: true };
  const calls = [];
  first([[a, 'end'], [b, 'close']], (...args) => calls.push(args));
  b.emit('close', payload, 42);
  a.emit('end');
  assert.deepEqual(calls, [[null, b, 'close', [payload, 42]]]);
  assert.equal(a.listenerCount('end'), 0);
  assert.equal(b.listenerCount('close'), 0);
});

test('cleans up competing listeners before calling back', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  first([[emitter, 'finish', 'close']], () => {
    calls++;
    assert.equal(emitter.listenerCount('finish'), 0);
    assert.equal(emitter.listenerCount('close'), 0);
    emitter.emit('close');
  });
  emitter.emit('finish');
  assert.equal(calls, 1);
});

test('passes an error payload through without wrapping it', () => {
  const emitter = new EventEmitter();
  const error = new Error('connection failed');
  let received;
  first([[emitter, 'finish', 'error']], (...args) => { received = args; });
  emitter.emit('error', error, 'extra');
  assert.deepEqual(received, [error, emitter, 'error', [error, 'extra']]);
  assert.equal(emitter.listenerCount('finish'), 0);
  assert.equal(emitter.listenerCount('error'), 0);
});

test('preserves non-Error error payloads', () => {
  const emitter = new EventEmitter();
  let received;
  first([[emitter, 'error']], (error) => { received = error; });
  emitter.emit('error', 'a string error');
  assert.equal(received, 'a string error');
});

test('preserves an error event with no payload', () => {
  const emitter = new EventEmitter();
  let received;
  first([[emitter, 'error']], (...args) => { received = args; });
  emitter.emit('error');
  assert.deepEqual(received, [undefined, emitter, 'error', []]);
});

test('supports symbol event names', () => {
  const emitter = new EventEmitter();
  const event = Symbol('ready');
  let received;
  first([[emitter, event]], (...args) => { received = args; });
  emitter.emit(event, 'ready');
  assert.deepEqual(received, [null, emitter, event, ['ready']]);
});

test('deferred callback assignment and replacement preserve the thunk API', () => {
  const emitter = new EventEmitter();
  const calls = [];
  const handle = first([[emitter, 'finish']], () => calls.push('original'));
  handle(() => calls.push('replacement'));
  emitter.emit('finish');
  assert.deepEqual(calls, ['replacement']);

  const later = first([[emitter, 'ready']]);
  later(() => calls.push('deferred'));
  emitter.emit('ready');
  assert.deepEqual(calls, ['replacement', 'deferred']);
});

test('cancellation removes only this group and is idempotent', () => {
  const emitter = new EventEmitter();
  let unrelated = 0;
  let calls = 0;
  emitter.on('finish', () => { unrelated++; });
  const handle = first([[emitter, 'finish', 'close']], () => { calls++; });
  handle.cancel();
  handle.cancel();
  handle(() => { calls++; });
  emitter.emit('finish');
  assert.equal(calls, 0);
  assert.equal(unrelated, 1);
  assert.equal(emitter.listenerCount('finish'), 1);
  assert.equal(emitter.listenerCount('close'), 0);
});

test('cancellation after completion is harmless', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  const handle = first([[emitter, 'finish']], () => { calls++; });
  emitter.emit('finish');
  handle.cancel();
  handle.cancel();
  handle(() => { calls++; });
  emitter.emit('finish');
  assert.equal(calls, 1);
});

test('unrelated listeners survive successful completion', () => {
  const emitter = new EventEmitter();
  const existing = () => {};
  emitter.on('finish', existing);
  first([[emitter, 'finish', 'close']], () => {});
  emitter.emit('finish');
  assert.deepEqual(emitter.listeners('finish'), [existing]);
});

test('duplicate event registrations in one tuple invoke the callback once', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  first([[emitter, 'finish', 'finish']], () => { calls++; });
  emitter.emit('finish');
  assert.equal(calls, 1);
  assert.equal(emitter.listenerCount('finish'), 0);
});

test('duplicate source tuples invoke the callback once', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  first([[emitter, 'finish'], [emitter, 'finish']], () => { calls++; });
  emitter.emit('finish');
  assert.equal(calls, 1);
});

test('event emission from a removeListener hook cannot invoke twice', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  first([[emitter, 'finish', 'close']], () => { calls++; });
  emitter.on('removeListener', (event) => {
    if (event === 'finish') emitter.emit('close');
  });
  emitter.emit('finish');
  assert.equal(calls, 1);
  assert.equal(emitter.listenerCount('close'), 0);
});

test('a newListener hook can settle the group without leaking a late listener', () => {
  const emitter = new EventEmitter();
  let calls = 0;
  emitter.on('newListener', (event) => {
    if (event === 'second') emitter.emit('first');
  });
  first([[emitter, 'first', 'second', 'third']], () => { calls++; });
  assert.equal(calls, 1);
  for (const event of ['first', 'second', 'third']) {
    assert.equal(emitter.listenerCount(event), 0);
  }
});

test('listener cleanup holds if the callback throws', () => {
  const emitter = new EventEmitter();
  const error = new Error('callback failed');
  first([[emitter, 'finish', 'close']], () => { throw error; });
  assert.throws(() => emitter.emit('finish'), (caught) => caught === error);
  assert.equal(emitter.listenerCount('finish'), 0);
  assert.equal(emitter.listenerCount('close'), 0);
});

test('validates all sources before attaching any listeners', () => {
  const emitter = new EventEmitter();
  assert.throws(() => first([[emitter, 'finish'], [emitter]], () => {}), TypeError);
  assert.equal(emitter.listenerCount('finish'), 0);
  assert.throws(() => first([[emitter, 'finish'], [{}, 'close']], () => {}), TypeError);
  assert.equal(emitter.listenerCount('finish'), 0);
});

test('rejects invalid input and callback types explicitly', () => {
  const emitter = new EventEmitter();
  for (const source of [null, {}, 1, 'event']) {
    assert.throws(() => first(source, () => {}), TypeError);
  }
  for (const source of [null, {}, [], [emitter], [emitter, 3], [emitter, null]]) {
    assert.throws(() => first([source], () => {}), TypeError);
  }
  assert.throws(() => first([[emitter, 'finish']], null), TypeError);
  const handle = first([[emitter, 'finish']], () => {});
  assert.throws(() => handle(null), TypeError);
  handle.cancel();
});

test('an event before callback assignment throws after cleanup', () => {
  const emitter = new EventEmitter();
  first([[emitter, 'finish', 'close']]);
  assert.throws(() => emitter.emit('finish'), /a listener must be set/);
  assert.equal(emitter.listenerCount('finish'), 0);
  assert.equal(emitter.listenerCount('close'), 0);
});

test('rolls back subscriptions if an emitter throws during registration', () => {
  const error = new Error('registration failed');
  class FailingEmitter extends EventEmitter {
    on(event, listener) {
      super.on(event, listener);
      if (event === 'bad') throw error;
      return this;
    }
  }
  const emitter = new FailingEmitter();
  assert.throws(() => first([[emitter, 'first', 'bad']], () => {}), (caught) => caught === error);
  assert.equal(emitter.listenerCount('first'), 0);
  assert.equal(emitter.listenerCount('bad'), 0);
});

test('snapshots source tuples before newListener hooks can mutate them', () => {
  const emitter = new EventEmitter();
  const source = [emitter, 'finish', 'close'];
  let received;
  emitter.on('newListener', (event) => {
    if (event === 'finish') source[2] = 'changed';
  });
  first([source], (_error, _emitter, event) => { received = event; });
  emitter.emit('close');
  assert.equal(received, 'close');
  assert.equal(emitter.listenerCount('finish'), 0);
});

test('empty source lists return an inert cancellable handle', () => {
  const handle = first([], () => { assert.fail('must not be called'); });
  handle.cancel();
  handle(() => {});
  handle.cancel();
});

test('throwing removal hooks still detach all competitors and preserve the first error', () => {
  const emitter = new EventEmitter(), failure = new Error('removal hook');
  const handle = first([[emitter, 'a', 'b', 'c']], () => assert.fail('cancelled'));
  emitter.on('removeListener', () => { throw failure; });
  assert.throws(() => handle.cancel(), error => error === failure);
  for (const name of ['a', 'b', 'c']) assert.equal(emitter.listenerCount(name), 0);
  handle.cancel();
});

test('registration failure wins over rollback failures, with all listeners detached', () => {
  const emitter = new EventEmitter(), original = new Error('on failed');
  emitter.on = function(name, listener) {
    EventEmitter.prototype.on.call(this, name, listener);
    if (name === 'b') throw original;
    return this;
  };
  EventEmitter.prototype.on.call(emitter, 'removeListener', () => { throw new Error('cleanup failed'); });
  assert.throws(() => first([[emitter, 'a', 'b']], () => {}), error => error === original);
  assert.equal(emitter.listenerCount('a'), 0);
  assert.equal(emitter.listenerCount('b'), 0);
});

test('synchronous structural emitters may finish during on()', () => {
  const entries = new Map(); let count = 0;
  const emitter = {on(name, fn) { entries.set(name, fn); fn(42); }, removeListener(name) { entries.delete(name); }};
  first([[emitter, 'ready', 'later']], (_error, original, name, args) => {
    assert.equal(original, emitter); assert.equal(name, 'ready'); assert.deepEqual(args, [42]); count++;
  });
  assert.equal(count, 1); assert.equal(entries.size, 0);
});

test('500 generated ordinary event races agree with the original implementation', () => {
  const upstream = require('./fixtures/ee-first-1.1.1.cjs');
  function sample(implementation, seed) {
    const emitters = [new EventEmitter(), new EventEmitter(), new EventEmitter()];
    const symbol = Symbol.for('sample'); const names = ['', 'ready', symbol, 'error'];
    const sources = emitters.map((emitter, i) => [emitter, names[(seed + i) % 4], names[(seed + i + 1) % 4]]);
    const calls = [];
    for (const emitter of emitters) emitter.on('error', () => {});
    const handle = implementation(sources);
    handle((error, emitter, event, args) => calls.push([error, emitters.indexOf(emitter), String(event), args]));
    if (seed % 5 === 0) handle.cancel();
    const source = sources[seed % 3]; source[0].emit(source[1 + seed % 2], seed, 'payload');
    handle.cancel();
    return [calls, emitters.map(e => names.map(n => e.listenerCount(n)))];
  }
  for (let i = 0; i < 500; i++) assert.deepEqual(sample(first, i), sample(upstream, i), 'seed '+i);
});


test('a reentrant winner followed by a registration throw removes the late listener', () => {
  const emitter = new EventEmitter(), failure = new Error('late registration failed'); let calls = 0;
  emitter.on('newListener', name => { if (name === 'b') emitter.emit('a'); });
  emitter.on = function(name, listener) {
    EventEmitter.prototype.on.call(this, name, listener);
    if (name === 'b') throw failure;
    return this;
  };
  assert.throws(() => first([[emitter, 'a', 'b', 'c']], () => { calls++; }), error => error === failure);
  assert.equal(calls, 1);
  for (const name of ['a', 'b', 'c']) assert.equal(emitter.listenerCount(name), 0);
});
