'use strict';
// Reproduce the installed SDK's wire version when testing its replacement.
process.env.VPM_STRIPE_APP = '1';
require('./compare.cjs');
