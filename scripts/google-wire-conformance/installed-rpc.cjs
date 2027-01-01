'use strict';
// Resolve the actual SDK from each installation, with no module hooks. Both
// runs use the control server's codec, even for the candidate's requests.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const {startServer, scenario} = require('../firestore-conformance/wire.cjs');

async function compare(control, candidate) {
  const grpc = control('@grpc/grpc-js');
  const loader = control('@grpc/proto-loader');
  assert.equal(control('protobufjs/package.json').name, 'protobufjs');
  assert.equal(candidate('protobufjs/package.json').name, 'vprotobufjs');
  async function run(load) {
    const F = load('@google-cloud/firestore');
    const server = await startServer({grpc,loader});
    const db = new F.Firestore({projectId:'p',host:'127.0.0.1:'+server.port,ssl:false});
    try {
      const results = await scenario(db,F);
      return {results,log:server.log};
    } finally {
      await db.terminate();
      server.close();
    }
  }
  const expected = await run(control);
  const actual = await run(candidate);
  assert.deepEqual(actual,expected);
  console.log(Object.keys(actual.results).length,'Firestore results and',actual.log.length,'decoded RPCs match the control');
}
const [control, candidate] = process.argv.slice(2).map(dir => createRequire(path.resolve(dir,'package.json')));
compare(control,candidate).catch(error => {console.error(error);process.exitCode=1;});
