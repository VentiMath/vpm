'use strict';
// A named long override and protobuf's own vlong import may be separate
// module instances. Check both directions with values a Number cannot hold.
const assert = require('node:assert/strict');
const path = require('node:path');
const {createRequire} = require('node:module');
const root = createRequire(path.resolve(process.argv[2],'package.json'));
const loader = root('@grpc/proto-loader');
const pb = root('protobufjs');
const {Long} = loader;
const ProtoLong = pb.util.Long;
assert.equal(createRequire(root.resolve('@grpc/proto-loader'))('long/package.json').name, 'vlong');
assert.equal(createRequire(root.resolve('protobufjs'))('vlong/package.json').name, 'vlong');
const schema = {nested:{test:{nested:{Limits:{fields:{
  signed:{type:'int64',id:1}, unsigned:{type:'uint64',id:2},delta:{type:'sint64',id:3}
}}}}}};
const descriptor = loader.fromJSON(schema)['test.Limits'];
const type = pb.Root.fromJSON(schema).lookupType('test.Limits');
for (const [signed,unsigned] of [
  ['-9223372036854775808','18446744073709551615'],
  ['-9007199254740993','9223372036854775808'],
  ['9223372036854775807','9007199254740993'],
]) {
  const expected = {signed,unsigned,delta:signed};
  const input = {signed: Long.fromString(signed),unsigned: Long.fromString(unsigned,true),delta:ProtoLong.fromString(signed)};
  assert.ok(ProtoLong.isLong(input.signed) && Long.isLong(input.delta));
  const data = descriptor.serialize(input);
  const decoded = type.decode(data);
  assert.deepEqual(type.toObject(decoded,{longs:String}), expected);
  const back = descriptor.deserialize(type.encode(decoded).finish());
  for (const [key,value] of Object.entries(expected)) {
    assert.ok(Long.isLong(back[key]));
    assert.equal(back[key].unsigned, key === 'unsigned');
    assert.equal(Long.fromValue(back[key]).toString(),value);
  }
}
console.log('gRPC and protobuf round-trip signed, unsigned and zigzag boundaries across both long imports');
