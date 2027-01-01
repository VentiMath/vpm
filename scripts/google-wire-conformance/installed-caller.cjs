'use strict';
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const host = path.resolve(process.argv[2]);
const load = createRequire(path.join(host,'package.json'));
const field = 'google.firestore.v1.Firestore';
const firestore = createRequire(load.resolve('@google-cloud/firestore'));
const proto = firestore('protobufjs');
const packageRoot = path.dirname(firestore.resolve('protobufjs/package.json'));
for (const excluded of ['src','ext/descriptor-compat.js','ext/debug','ext/protojson.js','ext/textformat.js']) {
  assert.ok(!fs.existsSync(path.join(packageRoot,excluded)),excluded);
}
const schema = firestore('../protos/v1.json');
const aliases = load('@grpc/proto-loader').fromJSON(schema,{longs:String,oneofs:true})[field];
const methods = proto.Root.fromJSON(schema).lookupService(field).methodsArray;
assert.ok(methods.length >= 17);
for (const {name} of methods) {
  assert.equal(aliases[name].originalName,name[0].toLowerCase()+name.slice(1));
}
const request = {name:'projects/p/databases/(default)/documents/a/b'};
assert.equal(aliases.GetDocument.requestDeserialize(aliases.GetDocument.requestSerialize(request)).name,request.name);
const api = createRequire(load.resolve('@google-cloud/firestore-api'));
for (const parent of [load,api]) {
  const gax = parent('google-gax');
  assert.equal(gax.protobuf.Root,proto.Root);
  assert.equal(gax.protobufMinimal.Reader,proto.Reader);
  const atGax = createRequire(parent.resolve('google-gax'));
  const logger = atGax.resolve('google-logging-utils/package.json');
  const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const digest = hash(logger);
  assert.equal(hash(atGax.resolve('google-logging-utils')),'1202c23cfd16da181c688f8495c64ce2147b1d7c6027c83d70db3be61a5ef528');
  assert.equal(digest,'8aaeec3378352a318cbf208cc038b1208e0e53b15689233b5d5516b5b57864fc');
}
for (const name of ['logging','integers']) {
  execFileSync(process.execPath,[path.join(__dirname,name+'.cjs'),host],{stdio:'inherit',timeout:30000});
}
console.log(methods.length,'Firestore aliases and GetDocument request passed on installed SDKs');
