'use strict';

const { EventConversionError, isBinaryCloudEvent, getBinaryCloudEventContext,
  byCloud, authFields, messageType } = require('../cloud_events');

function parseSource(source) {
  const start = source.indexOf('//');
  const end = source.indexOf('/', start + 2);
  if (start < 0 || end <= start + 2 || end === source.length - 1) {
    throw new EventConversionError('Invalid CloudEvent source');
  }
  return { service: source.slice(start + 2, end), name: source.slice(end + 1) };
}

function convert(event, data) {
  const mapping = byCloud.get(event.type);
  if (!mapping) return { data, context: event };
  const { name, service } = parseSource(event.source);
  const context = { eventId: event.id, eventType: mapping.eventType, timestamp: event.time,
    resource: event.subject ? name + '/' + event.subject : name };
  switch (service) {
    case 'storage.googleapis.com':
      context.resource = { service, type: data.kind, name: context.resource };
      break;
    case 'pubsub.googleapis.com': {
      context.resource = { service, type: messageType, name };
      const { messageId, publishTime, ...payload } = data.message ?? data;
      data = payload;
      break;
    }
    case 'firebaseauth.googleapis.com':
      data = authFields(data, false);
      context.resource = name;
      break;
    case 'firebasedatabase.googleapis.com':
      context.resource = context.resource.replace(/\/locations\/[^/]+/, '');
      break;
  }
  return { data, context };
}

exports.parseSource = parseSource;
exports.cloudEventToBackgroundEventMiddleware = (req, _res, next) => {
  if (isBinaryCloudEvent(req)) req.body = convert(getBinaryCloudEventContext(req), req.body);
  next();
};
