'use strict';
const fs = require('node:fs');
const path = require('node:path');
module.exports = function installed(dir, manager, run, installOnly) {
  const file = path.join(dir, 'client.mjs');
  fs.writeFileSync(file, [
    "import {createRequire} from 'node:module';",
    "import assert from 'node:assert/strict';",
    "import Stripe, {Stripe as Named} from 'vstripe';",
    "assert.equal(Stripe, Named);",
    "assert.equal(Stripe, createRequire(import.meta.url)('vstripe'));",
    "assert.equal((await import('vstripe')).default, Stripe);",
    "assert.equal(Stripe.API_VERSION, '2026-10-28.endive');",
  ].join('\n'));
  for (const runtime of ['node', 'bun']) {
    run(runtime, [file], dir);
    if (!installOnly) {
      run(runtime, [require.resolve('./run.cjs'), 'vpm'], dir, {VPM_STRIPE_INSTALL: dir});
    }
  }
  console.log(manager, 'installed Stripe entry points passed' + (installOnly ? '' : ' with Checkout and signed webhooks'));
};
