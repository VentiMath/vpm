'use strict';

const { createServer } = require('node:http');
const express = require('vexpress');
const finished = require('von-finished');
const { asyncLocalStorageMiddleware } = require('./async_local_storage');
const { executionContextMiddleware } = require('./execution_context');
const { wrapUserFunction } = require('./function_wrappers');
const { timeoutMiddleware } = require('./middleware/timeout');
const bodyReader = require('./body_parser');

function complete(_error, response) { response.locals.functionExecutionFinished = true; }

exports.getServer = (handler, options) => {
  const { signatureType = 'http', ignoredRoutes, timeoutMilliseconds } = options;
  const isHttp = signatureType === 'http';
  const app = express();
  app.enable('trust proxy');
  app.disable('etag');
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    if (!isHttp && req.method !== 'POST') return res.status(404).end();
    res.locals.functionExecutionFinished = false;
    if (isHttp) finished(res, complete);
    next();
  });
  app.use(bodyReader(), executionContextMiddleware, asyncLocalStorageMiddleware);
  if (!isHttp) {
    app.use(require('./pubsub_middleware').legacyPubSubEventMiddleware);
    app.use(signatureType === 'event'
      ? require('./middleware/cloud_event_to_background_event').cloudEventToBackgroundEventMiddleware
      : require('./middleware/background_event_to_cloud_event').backgroundEventToCloudEventMiddleware);
  }
  const exclude = ignoredRoutes == null ? (isHttp && ['/favicon.ico', '/robots.txt']) : ignoredRoutes.trim();
  if (exclude) app.use(exclude, (_req, res) => res.status(404).end());
  if (timeoutMilliseconds) app.use(timeoutMiddleware(timeoutMilliseconds));
  const route = isHttp ? 'all' : 'post';
  app[route]('/{*splat}', wrapUserFunction(handler, signatureType));
  return createServer(app);
};
