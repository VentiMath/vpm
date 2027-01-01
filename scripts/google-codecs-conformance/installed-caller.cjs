'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const schema = createRequire(root.resolve('@google-cloud/firestore'))('../protos/v1.json');
const service = 'google.firestore.v1.Firestore';
const name = 'projects/local/databases/(default)/documents/lessons/one';
const payload = Buffer.from(JSON.stringify({
  name, createTime:'2026-10-30T12:34:56.123456789Z',
  fields: {score:{integerValue:'9007199254740993'},source:{bytesValue:'AP+A'}},
}));
for (const parent of [root,createRequire(root.resolve('@google-cloud/firestore-api'))]) {
  const gax = createRequire(parent.resolve('google-gax'));
  const grpc = createRequire(gax.resolve('@grpc/grpc-js'));
  const readers = gax('@grpc/grpc-js/package.json').name === 'vgrpc-js' ? [gax] : [gax,grpc];
  for (const source of readers) {
    const loader = source('@grpc/proto-loader');
    assert.equal(source('@grpc/proto-loader/package.json').name,'vgrpc-proto-loader');
    const methods = loader.fromJSON(schema,{longs:String})[service];
    assert.equal(Object.keys(methods).length,17);
    for (const [rpc,def] of Object.entries(methods)) {
      assert.equal(def.originalName,rpc[0].toLowerCase()+rpc.slice(1));
    }
    const read = methods.GetDocument;
    assert.equal(read.requestDeserialize(read.requestSerialize({name})).name,name);
    const test = loader.fromJSON({nested:{Row:{fields:{id:{type:'int64',id:1}}}}}).Row;
    const id = loader.Long.fromString('-9223372036854775808');
    assert.equal(test.deserialize(test.serialize({id})).id.toString(),id.toString());
  }

  assert.equal(gax('proto3-json-serializer/package.json').name,'vproto3-json-serializer');
  assert.equal(gax('protobufjs/package.json').name,'vprotobufjs');
  const {GrpcClient} = gax('./fallback');
  GrpcClient.clearProtoCache();
  const client = new GrpcClient({auth:{}});
  const types = client.loadProtoJSON(structuredClone(schema)).resolveAll();
  const {GetDocument} = types.lookupService(service).methods;
  const rest = gax('./fallbackRest');
  const req = rest.encodeRequest(GetDocument,'https','firestore.example',443,{name},false,true);
  assert.equal(req.method,'GET');
  assert.equal(decodeURIComponent(new URL(req.url).pathname),'/v1/'+name);
  const response = rest.decodeResponse(GetDocument,true,payload);
  assert.equal(String(response.fields.score.integerValue),'9007199254740993');
  assert.deepEqual([...response.fields.source.bytesValue],[0,255,128]);
  assert.equal(response.createTime.nanos,123456789);
  GrpcClient.clearProtoCache();
  console.log(gax('../../package.json').version,'GAX gRPC and REST checks passed');
}
