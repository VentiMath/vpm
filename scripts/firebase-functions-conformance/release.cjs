'use strict';
// Only new archives belong to this tag. Reuse verified SDK and HTTP dependencies.
const google = require('../google-firestore-sdk-conformance/client-release.cjs');
const externalPins = {
  ...google.externalPins,
  "vgoogle-cloud-firestore": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vgoogle-cloud-firestore-9.4.0.tgz",
  "vgoogle-cloud-firestore-api": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vgoogle-cloud-firestore-api-0.7.1.tgz",
  "vgoogle-cloud-storage": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vgoogle-cloud-storage-8.4.0.tgz",
  "vgoogle-gax": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vgoogle-gax-6.14.0.tgz",
  "vgoogle-auth-library": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vgoogle-auth-library-11.3.2.tgz",
  "vopentelemetry-api": "https://github.com/VentiMath/vpm/releases/download/vgoogle-cloud-firestore-9.4.0/vopentelemetry-api-1.10.0.tgz",
  "vjsonwebtoken": "https://github.com/VentiMath/vpm/releases/download/vjsonwebtoken-9.0.3/vjsonwebtoken-9.0.3.tgz",
  "vqs": "https://github.com/VentiMath/vpm/releases/download/vqs-6.17.2/vqs-6.17.2.tgz",
  "vstatuses": "https://github.com/VentiMath/vpm/releases/download/vmsw-2.7.5/vstatuses-3.0.0.tgz",
};
const installedHashes = {
  ...google.installedHashes,
  "vgoogle-cloud-firestore": "1543e8153cb040fee872652dd53a1525de5d25c22b7956278fa527ef2e0640c8",
  "vgoogle-cloud-firestore-api": "fae69454b4c0344d092cffda5aced762f72869b843678d4b61d0efb280020247",
  "vgoogle-cloud-storage": "c85f3752f929437b5cee17453314d6008bde90b39f67177691572de76b0a683a",
  "vgoogle-gax": "e3d65c9ceaf1e159010c18005dd359180664081482fa84758e3b7d60555a87a4",
  "vgoogle-auth-library": "1778158bf2a74e5ce424133bcf56e933a26dcc927abc89557680edc4b45adb16",
  "vopentelemetry-api": "abad655e2b3a51a3086fa46035f46dfed94a2152a8f24202cc89de28fc36e738",
  "vjsonwebtoken": "32f82b3938ffb7163d488484639debca9505fb2e80ad5f732ae96b7aed3cb03a",
  "vqs": "541fbcd7e00f1ec3a44f771d003ab301fa2f156379e00006364405c80e1bd586",
  "vstatuses": "1ccee7a7bea7c0319deaba762abea3fca0fa07b9d4075fe28ef784f6fb90553f",
};
module.exports = {
  fixture: 'firebase-functions',
  names: [
    'vfirebase-functions', 'vfirebase-admin', 'vexpress', 'vrouter',
    'vaccepts', 'vbody-parser', 'vbytes', 'vcontent-disposition',
    'vcontent-type', 'vcookie', 'vcookie-signature', 'vcors',
    'vdepd', 'vee-first', 'vencodeurl', 'vescape-html',
    'vetag', 'vfinalhandler', 'vforwarded', 'vfresh',
    'vhttp-errors', 'vipaddr', 'vjwks-rsa', 'vmedia-typer',
    'vmerge-descriptors', 'vmime-db', 'vmime-types', 'vnegotiator',
    'von-finished', 'vonce', 'vparseurl', 'vpath-to-regexp',
    'vproxy-addr', 'vrange-parser', 'vraw-body', 'vsend',
    'vserve-static', 'vtype-is', 'vvary',
  ],
  direct: ['vfirebase-functions', 'vfirebase-admin'],
  peers: {'vgoogle-cloud-storage': externalPins['vgoogle-cloud-storage']},
  // These imports are owned by the unmodified Functions Framework.
  overrides: {express:'vexpress', 'body-parser':'vbody-parser', 'on-finished':'von-finished'},
  existingOverrides: {
    'fast-deep-equal': externalPins['vfast-deep-equal'],
    minimist:'https://github.com/VentiMath/vpm/releases/download/vread-package-up-11.0.0/vminimist-1.2.8.tgz',
    'read-package-up':'https://github.com/VentiMath/vpm/releases/download/vread-package-up-11.0.0/vread-package-up-11.0.0.tgz',
  },
  host: {'@google-cloud/functions-framework':'5.0.2'},
  includeOptional: true,
  // The JWT and HTTP releases pinned the same vms files under different
  // asset URLs. Both must match the same installed-tree hash.
  externalEdges: {vjsonwebtoken:{vms:'https://github.com/VentiMath/vpm/releases/download/vjsonwebtoken-9.0.3/vms-2.1.3.tgz'}},
  externalPins, installedHashes,
};
