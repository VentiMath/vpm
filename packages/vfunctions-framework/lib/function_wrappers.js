'use strict';

const domain = require('node:domain');
const { isBinaryCloudEvent, getBinaryCloudEventContext } = require('./cloud_events');
const { sendResponse } = require('./invoker');
const { sendCrashResponse } = require('./logger');

function eventArguments(req, legacy) {
  if (legacy) {
    const { data, context, ...attributes } = req.body;
    return [data, context === undefined ? attributes : context];
  }
  const event = isBinaryCloudEvent(req)
    ? { ...getBinaryCloudEventContext(req), data: req.body }
    : req.body;
  const traceparent = req.header('traceparent');
  return [traceparent ? { ...event, traceparent } : event];
}

// Inspect only once. In particular, don't let a custom thenable call back
// synchronously, settle twice, or override the receiver via its own .call.
function observe(result, failed) {
  if (result == null) return;
  const then = result.then;
  if (typeof then !== 'function') return;
  Promise.resolve({ then: (resolve, reject) => Reflect.apply(then, result, [resolve, reject]) }).catch(failed);
}

exports.wrapUserFunction = (handler, signature) => {
  const http = signature === 'http';
  const legacy = signature === 'event';
  const callback = handler.length > (legacy ? 2 : 1);
  return (req, res) => {
    const scope = domain.create();
    const active = () => !res.locals.functionExecutionFinished && !res.writableEnded && !res.destroyed;
    function failed(err) {
      if (!active()) return console.error('Exception from a finished function', err);
      res.locals.functionExecutionFinished = true;
      sendCrashResponse({ err, res, statusHeader: http ? 'crash' : 'error' });
    }
    scope.on('error', failed);
    scope.run(() => {
      try {
        if (http) return observe(handler(req, res), failed);
        const args = eventArguments(req, legacy);
        const done = scope.bind((error, result) => {
          if (!active()) return;
          res.locals.functionExecutionFinished = true;
          sendResponse(result, error, res);
        });
        if (callback) {
          observe(handler(...args, done), failed);
        } else {
          Promise.resolve(handler(...args)).then(result => done(null, result), failed);
        }
      } catch (error) { failed(error); }
    });
  };
};
