'use strict';

class EventConversionError extends Error {}

// Protocol names are data. Build both indexes from the same event families
// so a conversion can always find its inverse, except for the legacy aliases.
const byCloud = new Map();
const byBackground = new Map();
function family(service, cloud, legacy, verbs) {
  for (const [oldVerb, newVerb] of Object.entries(verbs)) {
    const record = { service: service + '.googleapis.com', type: cloud + newVerb, eventType: legacy + oldVerb };
    byCloud.set(record.type, record);
    byBackground.set(record.eventType, record);
  }
}
const mutations = { create: 'created', update: 'updated', delete: 'deleted', write: 'written' };
family('firestore', 'google.cloud.firestore.document.v1.', 'providers/cloud.firestore/eventTypes/document.', mutations);
family('firebasedatabase', 'google.firebase.database.ref.v1.', 'providers/google.firebase.database/eventTypes/ref.', mutations);
family('firebase', 'google.firebase.analytics.log.v1.', 'providers/google.firebase.analytics/eventTypes/event.', { log: 'written' });
family('firebaseauth', 'google.firebase.auth.user.v1.', 'providers/firebase.auth/eventTypes/user.', { create: 'created', delete: 'deleted' });
family('storage', 'google.cloud.storage.object.v1.', 'google.storage.object.', {
  archive: 'archived', finalize: 'finalized', delete: 'deleted', metadataUpdate: 'metadataUpdated',
});
family('pubsub', 'google.cloud.pubsub.topic.v1.', 'google.pubsub.topic.', { publish: 'messagePublished' });
byBackground.set('providers/cloud.storage/eventTypes/object.change', byBackground.get('google.storage.object.finalize'));
byBackground.set('providers/cloud.pubsub/eventTypes/topic.publish', byBackground.get('google.pubsub.topic.publish'));

function isBinaryCloudEvent(req) {
  return ['specversion', 'id', 'type', 'source'].every(name => req.header('ce-' + name));
}
function getBinaryCloudEventContext(req) {
  const entries = Object.keys(req.headers).filter(key => key.startsWith('ce-'));
  return Object.fromEntries(entries.map(key => [key.slice(3), req.header(key)]));
}

const messageType = 'type.googleapis.com/google.pubsub.v1.PubsubMessage';
function authFields(data, forward) {
  if (!data?.metadata) return data;
  const names = forward
    ? { createdAt: 'createTime', lastSignedInAt: 'lastSignInTime' }
    : { createTime: 'createdAt', lastSignInTime: 'lastSignedInAt' };
  return { ...data, metadata: Object.fromEntries(Object.entries(data.metadata)
    .map(([key, value]) => [Object.hasOwn(names, key) ? names[key] : key, value])) };
}

module.exports = { EventConversionError, isBinaryCloudEvent, getBinaryCloudEventContext,
  byCloud, byBackground, authFields, messageType };
