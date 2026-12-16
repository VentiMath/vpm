'use strict';

const { messageType, isBinaryCloudEvent } = require('./cloud_events');

exports.legacyPubSubEventMiddleware = (req, _res, next) => {
  const { subscription, context, message } = req.body ?? {};
  if (subscription && message?.messageId && message.data && !context && !isBinaryCloudEvent(req)) {
    const topic = /projects\/[^/?]+\/topics\/[^/?]+/.exec(req.path)?.[0];
    if (!topic) console.warn('Pub/Sub push URL has no project/topic path');
    req.body = {
      data: { data: message.data, attributes: message.attributes || {}, '@type': messageType },
      context: {
        eventType: 'google.pubsub.topic.publish', eventId: message.messageId,
        timestamp: message.publishTime || new Date().toISOString(),
        resource: { name: topic ?? null, service: 'pubsub.googleapis.com', type: messageType },
      },
    };
  }
  next();
};
