'use strict';
// Benchmark the API consumed by today's GAX 6 callers against their pinned
// protobuf.js 7 dependency, separate from the package's 8.x comparisons.
const assert = require('node:assert/strict');
const path = require('node:path');
const {run} = require('../../../scripts/bench-process.cjs');
const {consumer,from,roots} = require('../../../scripts/protobuf-conformance/consumers.cjs');
const root = path.resolve(__dirname,'..');
const fixture = '../../scripts/protobuf-conformance/';
const definition = path.resolve(path.dirname(from.resolve('@google-cloud/firestore')),'../protos/v1.json');
const input = {
  name:'projects/p/databases/(default)/documents/a/b',
  fields:{count:{integerValue:'9007199254740993'}, title:{stringValue:'hello'}}
};
const wire = Buffer.from('0a2c70726f6a656374732f702f6461746162617365732f2864656661756c74292f646f63756d656e74732f612f6212120a05636f756e74120910818080808080801012110a057469746c6512088a010568656c6c6f','hex');
const field = 'google.firestore.v1.Firestore';
function method(variant) {
  const loader = consumer(variant).protoLoader();
  return loader.fromJSON(require(definition), {longs:String,oneofs:true,defaults:false})[field].GetDocument;
}
const cases = [
  {name:'Firestore service definition',make(variant) {
    const loader = consumer(variant).protoLoader();
    const schema = require(definition);
    return () => loader.fromJSON(schema, {longs:String,oneofs:true,defaults:false})[field];
  },validate:service=>assert.equal(service.GetDocument.originalName,'getDocument')},
  {name:'GetDocument response encode',make(variant) {
    const rpc = method(variant);
    return () => rpc.responseSerialize(input);
  },validate:bytes=>assert.deepEqual(Buffer.from(bytes),wire)},
  {name:'GetDocument response decode',make(variant) {
    const rpc = method(variant);
    return () => rpc.responseDeserialize(wire);
  },validate(doc) {
    assert.equal(doc.name,input.name);
    assert.equal(doc.fields.count.integerValue,input.fields.count.integerValue);
    assert.equal(doc.fields.title.stringValue,'hello');
  }},
];
const files = ['package.json','index.js','runtime','bench/firestore.cjs','../vlong/index.js',
  fixture+'package-lock.json', fixture+'consumers.cjs',path.relative(root,definition),
  path.relative(root,path.join(roots.legacy,'package.json'))];
assert.match(require(path.join(roots.legacy,'package.json')).version,/^7\./);
run({root,upstream:'legacy',vpm:'vpm',files,cases}).catch(e=>{console.error(e);process.exitCode=1;});
