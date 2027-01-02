'use strict';
const gax = require('./release.cjs');
// Dependencies outside this group retain the URLs and full installed-tree
// digests from their verified manifests. Include the Storage-only branches.
const externalPins = {
  ...gax.externalPins,
  'vfast-deep-equal':'https://github.com/VentiMath/vpm/releases/download/vduplexify-4.1.3/vfast-deep-equal-3.1.3.tgz',
  'vasync-retry':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vasync-retry-1.3.3.tgz',
  'vretry':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vretry-0.13.1.tgz',
  'vduplexify':'https://github.com/VentiMath/vpm/releases/download/vduplexify-4.1.3/vduplexify-4.1.3.tgz',
  'vmime':'https://github.com/VentiMath/vpm/releases/download/vduplexify-4.1.3/vmime-4.1.2.tgz',
  'vp-limit':'https://github.com/VentiMath/vpm/releases/download/vread-package-up-11.0.0/vp-limit-7.3.3.tgz',
  'vyocto-queue':'https://github.com/VentiMath/vpm/releases/download/vread-package-up-11.0.0/vyocto-queue-1.2.2.tgz',
  'vteeny-request':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vteeny-request-11.1.1.tgz',
  'vhttp-proxy-agent':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vhttp-proxy-agent-9.1.0.tgz',
  'vstream-events':'https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vstream-events-1.0.5.tgz'
};
const installedHashes = {
  ...gax.installedHashes,
  'vfast-deep-equal':'02a81e644d507e77962e924914986f7cb96210e81c807cc6ca220090fad8b16d',
  'vasync-retry':'a188c845b75fdc94d14daefec3ac64d5a9195a091912a67e395140c4a2644a85',
  'vretry':'fb7ba77a909241ef4b0459ae29514a0672f8d8f030bb9a9fda54f1e63251bdcc',
  'vduplexify':'8acb7dccd7f449abb294707e2b8cc6a6d1e5f13c523b397ca77db4551a462cc4',
  'vmime':'39361458a83c25abc5c6b20af786fece48ab6aecc2c57d00060343d1dc95e6a6',
  'vp-limit':'37425d8e4b37184ccc2218bc1db4df7ff57ed9959dcc7dec89c2dd0b3b6aba79',
  'vyocto-queue':'cd96b8ede7dfb62dffc060b6b79504ca4547565d185d389cab7756b45b778f37',
  'vteeny-request':'86134f869ef29df72c0aae7b21cfa304ca5b005a9918e6d6aefa463c2e951778',
  'vhttp-proxy-agent':'dbc58056370e3561a86b748bd6c7eb665fe4231d2f07b9d62d6d2317522f684d',
  'vstream-events':'95cfa93a2da3a758f5d660b605efdec3c12935bbd8957fd6abeefaa4f637ea07'
};
module.exports = {
  fixture:'google-firestore-sdk',
  names:['vgoogle-cloud-firestore','vgoogle-cloud-firestore-api','vgoogle-cloud-storage',...gax.names],
  direct:[],
  overrides:{
    '@google-cloud/firestore':'vgoogle-cloud-firestore',
    '@google-cloud/storage':'vgoogle-cloud-storage',
    'google-auth-library':'vgoogle-auth-library'
  },
  existingOverrides:{protobufjs:externalPins.vprotobufjs,'fast-deep-equal':externalPins['vfast-deep-equal']},
  externalPins, installedHashes,
  includeOptional:true,
  host:{'firebase-admin':'14.5.0','firebase-functions':'7.4.0'}
};
