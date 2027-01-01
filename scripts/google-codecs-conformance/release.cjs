'use strict';
const wire = require('../google-wire-conformance/release.cjs');
const base = 'https://github.com/VentiMath/vpm/releases/download/vprotobufjs-8.8.1/';
const externalPins = {
  vprotobufjs: base+'vprotobufjs-8.8.1.tgz',
  vlong: base+'vlong-5.3.2.tgz',
  'vlodash.camelcase': base+'vlodash.camelcase-4.3.0.tgz',
};
const host = {...wire.host};
delete host['@grpc/proto-loader']; // GAX and grpc-js supply the real transitive edges.
module.exports = {
  fixture: 'google-codecs',
  names: ['vgrpc-proto-loader','vproto3-json-serializer'],
  direct: [],
  overrides: {'@grpc/proto-loader':'vgrpc-proto-loader','proto3-json-serializer':'vproto3-json-serializer'},
  existingOverrides: {protobufjs:externalPins.vprotobufjs,...wire.existingOverrides},
  externalPins,
  // Digest of the sorted [relative path, SHA256] entries in the verified
  // vprotobufjs-8.8.1 manifest, including each packed package.json.
  installedHashes: {
    vprotobufjs: 'd37877fcf113d53f95c3ba5406b7a64bafdac894dae46fc8c2d61ea9c8f10e27',
    vlong: '77e8a03212bbd1bef3edf38ce018c5d519f15e56a1cc6a8c8a8ae1202a52cfa6',
    'vlodash.camelcase': 'baf7d5603322c32237794d1892007f56d1a35d98f2b0fdea5370d4bc5d05390f',
  },
  host,
};
