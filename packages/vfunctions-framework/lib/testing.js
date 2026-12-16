'use strict';

const { getRegisteredFunction } = require('./function_registry');
exports.getFunction = name => getRegisteredFunction(name)?.userFunction;
exports.getTestServer = name => {
  const registration = getRegisteredFunction(name);
  if (!registration) throw new Error('Function is not registered: ' + name);
  return require('./server').getServer(registration.userFunction, {
    signatureType: registration.signatureType, timeoutMilliseconds: 0, ignoredRoutes: null,
  });
};
