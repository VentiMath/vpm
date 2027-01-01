'use strict';
const {PassThrough, Writable} = require('node:stream');
const {once} = require('node:events');
const {createRequire} = require('node:module');
const path = require('node:path');
const assert = require('node:assert/strict');
const {owner} = require('../google-http-conformance/installed.cjs');

async function exercise(gax) {
  assert.equal(gax('duplexify/package.json').name, 'vduplexify');
  const {StreamProxy, StreamType} = gax('./build/src/streamingCalls/streaming.js');
  const stream = new StreamProxy(StreamType.BIDI_STREAMING, () => {}, false, false);
  const transport = new PassThrough({objectMode: true});
  transport.cancel = () => transport.destroy();
  const first = {seq: 1},
    last = {seq: 2};
  stream.write(first);
  stream.setStream(() => transport, {});
  stream.end(last);
  const replies = [];
  for await (const item of stream) replies.push(item);
  assert.deepEqual(replies, [first, last]);
  const receiver = [];
  const client = new StreamProxy(StreamType.CLIENT_STREAMING, () => {}, false, false);
  const sink = new Writable({
    objectMode: true,
    write(value, encoding, done) {
      receiver.push(value);
      done();
    },
  });
  sink.cancel = () => sink.destroy();
  const drained = once(sink, 'finish');
  client.write(first);
  client.end(last);
  client.setStream(() => sink, {});
  await drained;
  assert.deepEqual(receiver, [first, last]);
  console.log('Checked queued and duplex writes on google-gax', gax('./package.json').version);
}

module.exports = async function gaxCalls(root) {
  const copies = new Set();
  for (const host of [root, owner(root, '@google-cloud/firestore-api')]) {
    const gax = owner(host, 'google-gax');
    const file = gax.resolve('./package.json');
    if (copies.has(file)) continue;
    copies.add(file);
    await exercise(gax);
  }
};
if (require.main === module) {
  const timer = setTimeout(() => {
    throw new Error('GAX streams did not finish');
  }, 10000);
  module.exports(createRequire(path.resolve(process.argv[2], 'package.json'))).then(
    () => clearTimeout(timer),
    (e) => {
      clearTimeout(timer);
      console.error(e);
      process.exitCode = 1;
    },
  );
}
