'use strict';

// The Functions transport needs the document service and its wire schema.
// Admin clients and generated implementations stay in the workspace.
module.exports = function documentProfile(manifest) {
  if (manifest.name !== 'vgoogle-cloud-firestore-api') throw new TypeError('Expected the Firestore API package');
  delete manifest.dependencies.vlong;
  delete manifest.dependencies['vgoogle-logging-utils'];
  manifest.description = 'Document service for the VPM Firestore application client';
  manifest.main = './application/index.cjs';
  manifest.types = './application/index.d.ts';
  manifest.files = [
    'README.md', 'LICENSE', 'PROVENANCE.json', 'application',
    'lib/services.js', 'v1/firestore_client_config.json', 'protos/protos.json'
  ];
  manifest.exports = {
    '.': {types: manifest.types, default: manifest.main},
    './package.json': './package.json'
  };
};
