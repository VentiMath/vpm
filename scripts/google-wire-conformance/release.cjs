'use strict';
module.exports = {
  fixture: 'google-wire',
  names: ['vprotobufjs','vlong','vlodash.camelcase'],
  direct: [],
  overrides: {protobufjs:'vprotobufjs',long:'vlong','lodash.camelcase':'vlodash.camelcase'},
  existingOverrides: {
    'google-logging-utils':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vgoogle-logging-utils-2.1.1.tgz',
  },
  host: {
    '@google-cloud/firestore':'9.4.0',
    '@google-cloud/firestore-api':'0.2.0',
    '@grpc/proto-loader':'0.8.0',
    'google-gax':'6.14.0',
    'google-auth-library':'11.3.2',
    'firebase-functions':'7.4.0',
    'firebase-admin':'14.5.0',
  },
};
