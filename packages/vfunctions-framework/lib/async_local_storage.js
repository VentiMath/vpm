'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');
const active = new AsyncLocalStorage();

exports.asyncLocalStorageMiddleware = ({ executionId, spanId }, _response, next) =>
  active.run({ executionId, spanId }, next);
exports.getCurrentContext = () => active.getStore();
