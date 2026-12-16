'use strict';

const { randomUUID } = require('node:crypto');

exports.executionContextMiddleware = (request, _response, next) => {
  request.executionId = request.header('function-execution-id') || randomUUID().slice(-12);
  const trace = request.header('X-Cloud-Trace-Context');
  const match = trace && /^\w+\/([0-9]+)(?:;o=.+)?$/.exec(trace);
  if (match) request.spanId = match[1];
  next();
};
