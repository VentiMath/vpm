'use strict';

const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const {PassThrough} = require('node:stream');
const path = require('node:path');
const from = createRequire(path.join(__dirname,'node_modules/@google-cloud/firestore-api/package.json'));
const gax = createRequire(from.resolve('google-gax'));
const id = gax.resolve('retry-request');
const stock = gax('retry-request');
const retry = process.argv.includes('--upstream') ? stock : require('../../packages/vretry-request');
let calls = 0;
require.cache[id].exports = (params, options) => {
  calls++;
  return retry(params,{...options, maxRetryDelay:0.001});
};
const {StreamProxy,StreamType} = gax('./streamingCalls/streaming.js');
async function watch() {
  const stream = new StreamProxy(StreamType.SERVER_STREAMING, () => {}, false, false);
  let attempts = 0;
  stream.setStream(() => {
    const source = new PassThrough({objectMode:true});
    source.cancel = () => source.destroy();
    const attempt = ++attempts;
    setImmediate(() => {
      if (attempt === 1) source.emit('error',Object.assign(new Error('unavailable'),{code:14}));
      else {
        source.emit('response',{statusCode:200});
        source.write({path:'demo/a'});
        source.end({path:'demo/b'});
      }
    });
    return source;
  },{}, {retries:1,noResponseRetries:1});
  const rows = [];
  for await (const entry of stream) rows.push(entry.path);
  assert.deepEqual(rows,['demo/a','demo/b']);
  assert.equal(attempts,2);
  assert.equal(calls,1);
  console.log('Firestore API nested GAX retried once and delivered two records in order');
}
const deadline = setTimeout(() => {throw new Error('Firestore stream did not finish');},5000);
watch().catch(error => {console.error(error);process.exitCode=1;})
  .finally(() => {clearTimeout(deadline);require.cache[id].exports = stock;});
