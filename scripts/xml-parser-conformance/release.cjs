'use strict';
module.exports = {
  fixture: 'xml-parser',
  direct: [],
  overrides: {'fast-xml-parser': 'vfast-xml-parser'},
  names: [
    'vfast-xml-parser', 'vfast-xml-builder', 'vnodable-entities', 'vis-unsafe',
    'vpath-expression-matcher', 'vxml-naming', 'vstrnum', 'vanynum',
  ],
  host: {'@google-cloud/storage': '8.4.0'},
};
