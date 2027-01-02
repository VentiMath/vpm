'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const firestore = createRequire(root.resolve('@google-cloud/firestore'));
const generated = createRequire(root.resolve('@google-cloud/firestore-api'));
const schema = firestore('../protos/v1.json');

async function exercise(load) {
  const api = load('google-gax');
  assert.equal(load('google-gax/package.json').name,'vgoogle-gax');
  const dir = path.dirname(load.resolve('google-gax/package.json'));
  const local = createRequire(load.resolve('google-gax'));
  assert.deepEqual(fs.readdirSync(path.join(dir,'build/src')).sort(),['jsonProtoCache.js','platform.d.ts']);
  assert.equal(api.OperationsClient, undefined);
  assert.equal(api.fallback,load('google-gax/fallback'));
  assert.equal(api.fallback,load('google-gax/build/src/fallback'));
  assert.equal(load('google-gax/build/src/protobuf').protobufMinimal, api.protobufMinimal);
  assert.equal(api.grpc,local('vgrpc-js'));
  assert.equal(api.grpc.Server,undefined);
  const otel = local('vopentelemetry-api');
  assert.equal(typeof otel.trace.getTracer,'function');
  assert.equal(otel.logs,undefined);
  const tracer = otel.trace.getTracer('gax');
  assert.equal(tracer.startSpan('read').isRecording(),false);
  const client = new api.GrpcClient({auth:{}});
  const tree = client.loadProtoJSON(schema);
  assert.equal(Object.keys(tree.google.firestore.v1.Firestore.service).length,17);
  assert.equal(client.loadProtoJSON(structuredClone(schema)),tree);

  const name = 'projects/test/databases/(default)/documents/books/one';
  const auth = {async fetch(url, options) {
    assert.equal(options.method,'GET');
    assert.equal(decodeURIComponent(new URL(url).pathname),'/v1/'+name);
    return Response.json({name,fields:{count:{integerValue:'9007199254740993'},note:{bytesValue:'AP+A'}},
      createTime:'2026-11-01T08:45:00.123456789Z'});
  }};
  const rest = new api.fallback.GrpcClient({auth,servicePath:'firestore.invalid',port:443});
  const service = rest.loadProtoJSON(schema).lookupService('google.firestore.v1.Firestore');
  const stub = await rest.createStub(service);
  try {
    const reply = await new Promise((resolve,reject) =>
      stub.getDocument({name},{},{},(err,doc)=>err ? reject(err) : resolve(doc)));
    assert.equal(String(reply.fields.count.integerValue),'9007199254740993');
    assert.deepEqual([...reply.fields.note.bytesValue],[0,255,128]);
    assert.equal(reply.createTime.nanos,123456789);
  } finally { stub.close(); }
}

async function main() {
  for (const parent of [firestore,generated]) await exercise(parent);
  const F = root('@google-cloud/firestore');
  const db = new F.Firestore({projectId:'fixture'});
  try { assert.equal(db.doc('lessons/one').path,'lessons/one'); }
  finally { await db.terminate(); }
  const {Storage} = root('@google-cloud/storage');
  const storage = new Storage({projectId:'fixture'});
  assert.equal(storage.bucket('course-fixture').name,'course-fixture');
  const admin = root('firebase-admin/app');
  const app = admin.initializeApp({projectId:'fixture'},'test');
  try {
    assert.equal(root('firebase-admin/firestore').getFirestore(app).doc('notes/test').id,'test');
    assert.equal(root('firebase-admin/storage').getStorage(app).bucket('fixture').name,'fixture');
  } finally { await admin.deleteApp(app); }
  console.log('Both generated imports, gRPC schema, REST, Firebase Admin, Storage and Firestore passed');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
