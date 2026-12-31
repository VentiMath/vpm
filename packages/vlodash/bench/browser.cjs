'use strict';
const path = require('node:path');
require('../../../scripts/bench-browser-pairs.cjs')({
  root: path.resolve(__dirname, '..'),
  control: path.resolve(__dirname, '../../../scripts/lodash-conformance'),
  description: 'Count duplicate page titles for search across 64 links against lodash 4.17.21',
  iterations: 1500,
  workload: pkg => `
    import _ from "${pkg === 'lodash' ? 'lodash-app' : pkg}";
    const sets = [0,1,2,3].map(start => Array.from({length:64}, (_, i) => ({
      title: (i + start) % 4 ? "page" + (i % 15) : "Practice & Library"
    })));
    window.runCase = i => _.countBy(sets[i % 4], 'title');
    window.readResult = counts => {
      if (counts['Practice & Library'] !== 16) throw new Error('Wrong duplicate count');
      return JSON.stringify(counts);
    };
  `,
}).catch(error => { console.error(error); process.exitCode = 1; });
