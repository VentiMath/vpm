'use strict';
const path = require('node:path');
require('../../../scripts/bench-browser-pairs.cjs')({
  root: path.resolve(__dirname, '..'),
  control: path.resolve(__dirname, '../../../scripts/qs-conformance'),
  description: 'Round-trip settings links including JSON and query encoding against qs 6.14.0',
  iterations: 500,
  workload: pkg => `
    import qs from "${pkg}";
    const settings = ${JSON.stringify(require('./inputs.cjs'))};
    window.runCase = i => {
      const link = qs.stringify({
        defaultSettings: JSON.stringify(settings[i % settings.length]),
        strictNullHandling: true
      });
      const parsed = qs.parse('?' + link, { ignoreQueryPrefix: true });
      return JSON.parse(parsed.defaultSettings);
    };
    window.readResult = value => JSON.stringify(value);
    if (typeof Buffer !== 'undefined' ||
        qs.stringify({ layout: { mode: 'dark' } }) !== 'layout%5Bmode%5D=dark') throw new Error('Browser nested query check failed');
    settings.forEach((input, i) => {
      if (JSON.stringify(window.runCase(i)) !== JSON.stringify(input)) throw new Error('Settings changed');
    });
  `,
}).catch(error => { console.error(error); process.exitCode = 1; });
