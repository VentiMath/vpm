'use strict';
const codecs = require('./release.cjs');
module.exports = {
  ...codecs,
  names:['vgrpc-js',...codecs.names],
  overrides:{'@grpc/grpc-js':'vgrpc-js',...codecs.overrides},
};
