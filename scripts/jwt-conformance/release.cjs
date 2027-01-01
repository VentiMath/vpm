'use strict';

// Firebase Admin imports jsonwebtoken, while the two Google clients import
// jws directly. Only these host keys need overrides. Internal VPM edges are
// exact URLs in the archives, including the separate vjws dependency.
module.exports = {
  names: ['vjsonwebtoken', 'vjws', 'vjwa', 'vms'],
  direct: [],
  overrides: {jsonwebtoken: 'vjsonwebtoken', jws: 'vjws'},
  fixture: 'jwt',
  host: {'firebase-admin': '14.5.0', 'google-auth-library': '11.3.2', gtoken: '8.0.0'},
};
