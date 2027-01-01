'use strict';

// Only the entry points required by the installed SDKs are overridden. In
// particular GAX's ESM Fetch 3 must never resolve to our Node Fetch 2 adapter.
module.exports = {
  fixture: 'google-http',
  direct: [],
  overrides: {
    gaxios: 'vgaxios',
    'gcp-metadata': 'vgcp-metadata',
    '@google-cloud/paginator': 'vpaginator',
    'async-retry': 'vasync-retry',
    'retry-request': 'vretry-request',
    'teeny-request': 'vteeny-request',
  },
  names: [
    'vgaxios', 'vgcp-metadata', 'vpaginator', 'vasync-retry', 'vretry-request',
    'vteeny-request', 'vretry', 'vnode-fetch', 'vextend', 'vagent-base',
    'vhttp-proxy-agent', 'vhttps-proxy-agent', 'vgoogle-logging-utils',
    'vjson-bigint', 'vstream-events', 'viconv-lite', 'vdebug', 'vms',
  ],
  host: {
    '@google-cloud/storage':'8.4.0', 'google-auth-library':'11.3.2',
    'google-gax':'6.14.0', '@google-cloud/firestore-api':'0.2.0', gtoken:'8.0.0',
  },
};
