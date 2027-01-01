'use strict';
module.exports = {
  fixture: 'storage-helpers',
  direct: [],
  overrides: {
    duplexify: 'vduplexify',
    '@google-cloud/projectify': 'vprojectify',
    '@google-cloud/promisify': 'vpromisify',
    mime: 'vmime',
    'fast-deep-equal': 'vfast-deep-equal',
    'base64-js': 'vbase64-js',
  },
  names: ['vduplexify', 'vprojectify', 'vpromisify', 'vmime', 'vfast-deep-equal', 'vbase64-js'],
  host: {
    '@google-cloud/storage': '8.4.0',
    'google-gax': '6.14.0',
    '@google-cloud/firestore': '9.4.0',
    '@google-cloud/firestore-api': '0.2.0',
    'google-auth-library': '11.3.2',
    'firebase-admin': '14.5.0',
    ajv: '8.18.0',
  },
};
