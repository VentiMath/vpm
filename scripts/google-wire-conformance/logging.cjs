'use strict';
// Load each SDK only after attaching the in-memory backend. Auth creates
// its static logger on import and GAX exposes its own logging entry point.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const api = createRequire(root.resolve('@google-cloud/firestore-api'));
const clients = [root, api].map(parent => {
  const gax = createRequire(parent.resolve('google-gax'));
  const auth = createRequire(gax.resolve('google-auth-library'));
  const logging = gax('google-logging-utils');
  for (const caller of [gax, auth]) {
    assert.equal(caller('google-logging-utils/package.json').name,'vgoogle-logging-utils');
    assert.equal(caller('google-logging-utils'),logging);
  }
  return {parent,gax,logging};
});
const logs = [];
const backend = {setFilters() {},log(...args) { logs.push(args); }};
const targets = new Set(clients.map(client => client.logging));
for (const logging of targets) logging.setBackend(backend);
try {
  for (const {parent,gax,logging} of clients) {
    const {AuthClient} = gax('google-auth-library');
    const {loggingUtils} = parent('google-gax');
    assert.equal(AuthClient.log,logging.log('auth'));
    assert.equal(loggingUtils.log,logging.log);
    const log = loggingUtils.log('gax').sublog('firestore');
    logs.length = 0;
    AuthClient.log.info('synthetic');
    log.warn('retry %d',2);
    assert.deepEqual(logs,[
      ['auth',{severity:'INFO'},'synthetic'],
      ['gax:firestore',{severity:'WARNING'},'retry %d',2]
    ]);
    logging.setBackend({setFilters(){},log() { throw new Error('unavailable log sink'); }});
    AuthClient.log.error('discard');
    logging.setBackend(backend);
    log.debug('reconnected');
    assert.deepEqual(logs.slice(2),[['gax:firestore',{severity:'DEBUG'},'reconnected']]);
  }
} finally {
  for (const logging of targets) logging.setBackend(null);
}
console.log('GAX and Auth logging passed through both Firestore branches, including a failed and restored sink');
