'use strict';

const { byBackground, EventConversionError, authFields, isBinaryCloudEvent } = require('../cloud_events');

const parts = new Map([
  ['storage.googleapis.com', ['buckets', 'objects']],
  ['firestore.googleapis.com', ['databases', 'documents']],
  ['firebasedatabase.googleapis.com', ['instances', 'refs']],
  ['firebase.googleapis.com', [null, 'events']],
]);

function splitResource({ eventType, resource }) {
  const service = resource?.service || byBackground.get(eventType)?.service;
  if (!service) throw new EventConversionError('Unknown event service for ' + eventType);
  const path = typeof resource === 'string' ? resource : resource?.name ?? '';
  const format = parts.get(service);
  if (!format) return { service, resource: path, subject: '' };
  const [group, child] = format;
  const fields = path.split('/');
  const cut = group ? 4 : 2;
  if (fields[0] !== 'projects' || !fields[1] || (group && (fields[2] !== group || !fields[3])) ||
      fields[cut] !== child || !fields[cut + 1]) {
    throw new EventConversionError('Invalid resource for ' + service);
  }
  const start = group === 'instances' ? 2 : 0;
  return { service, resource: fields.slice(start, cut).join('/'), subject: fields.slice(cut).join('/') };
}

function convert(body, context, type) {
  const { service, resource, subject } = splitResource(context);
  const event = {
    specversion: '1.0', datacontenttype: 'application/json', type, time: context.timestamp,
    id: context.eventId, source: '//' + service + '/' + resource, data: body.data,
  };
  if (subject) event.subject = subject;
  if (service === 'pubsub.googleapis.com') {
    const message = { ...body.data };
    message.publishTime ||= event.time;
    message.messageId ||= event.id;
    event.data = { message };
  } else if (service === 'firebaseauth.googleapis.com') {
    event.data = authFields(body.data, true);
    if (body.data?.uid) event.subject = 'users/' + body.data.uid;
  } else if (service === 'firebasedatabase.googleapis.com') {
    const region = body.domain === 'firebaseio.com' ? 'us-central1'
      : /^([\w-]+)\.firebasedatabase\.app$/.exec(body.domain)?.[1];
    if (!region) throw new EventConversionError('Invalid Firebase Database domain');
    event.source = '//' + service + '/projects/_/locations/' + region + '/' + resource;
  }
  return event;
}

exports.splitResource = splitResource;
exports.backgroundEventToCloudEventMiddleware = (req, _res, next) => {
  const body = req.body;
  const context = body?.context ?? body;
  const mapping = byBackground.get(context?.eventType);
  if (mapping && Object.hasOwn(context, 'resource') && Object.hasOwn(body, 'data') && !isBinaryCloudEvent(req)) {
    req.body = convert(body, context, mapping.type);
  }
  next();
};
