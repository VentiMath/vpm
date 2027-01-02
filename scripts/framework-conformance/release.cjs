'use strict';
// Google's Node buildpack detects the literal dependency key and starts
// .bin/functions-framework. The archive and its internal name remain VPM's.
const {existingOverrides} = require('../firebase-functions-conformance/release.cjs');
const base = 'https://github.com/VentiMath/vpm/releases/download/vfirebase-functions-7.4.0/';
module.exports = {
  fixture: 'framework',
  names: ['vfunctions-framework', 'vstripe'],
  direct: ['vfunctions-framework', 'vstripe'],
  installAs: {'vfunctions-framework':'@google-cloud/functions-framework'},
  externalPins: {
    'vexpress': base + 'vexpress-5.3.0.tgz',
    'von-finished': base + 'von-finished-2.4.2.tgz',
    'vbody-parser': base + 'vbody-parser-2.4.0.tgz',
    'vminimist': existingOverrides.minimist,
    'vread-package-up': existingOverrides['read-package-up'],
  },
};
