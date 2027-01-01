'use strict';

module.exports = {
  fixture: 'functions-helpers',
  direct: [],
  overrides: {
    'read-package-up': 'vread-package-up',
    minimist: 'vminimist',
    'p-limit': 'vp-limit',
    'html-entities': 'vhtml-entities',
    strnum: 'vstrnum',
  },
  names: ['vread-package-up', 'vminimist', 'vp-limit', 'vyocto-queue',
    'vhtml-entities', 'vstrnum', 'vanynum'],
  host: {
    '@google-cloud/functions-framework':'5.0.2',
    '@google-cloud/storage':'8.4.0',
    'fast-xml-parser':'5.12.0',
  },
};
