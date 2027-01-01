'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const esbuild = require('esbuild');

const out = path.join(__dirname, 'node_modules/.vpm-scheduler');
fs.mkdirSync(out, { recursive: true });
const entry = path.join(__dirname, 'browser-entry.jsx');
for (const kind of ['upstream', 'vpm']) {
  const install = kind === 'vpm' && process.env.VPM_SCHEDULER_INSTALL;
  const common = {
    bundle: true,
    format: 'iife',
    platform: 'browser',
    outfile: path.join(out, kind + '.js'),
    define: {
      'process.env.NODE_ENV': JSON.stringify(
        process.env.VPM_REACT_MODE || 'production',
      ),
      'process.env.VPM_COUNT_SCHEDULES': JSON.stringify(!install),
    },
  };
  if (!install) {
    esbuild.buildSync({
      ...common,
      entryPoints: [entry],
      alias: {
        scheduler: path.join(__dirname, 'instrument.cjs'),
        '@scheduler-runtime':
          kind === 'upstream'
            ? require.resolve('scheduler')
            : process.env.VPM_SCHEDULER_ENTRY ||
              path.resolve(__dirname, '../../packages/vscheduler/index.cjs'),
      },
    });
    continue;
  }

  // Let the installed React DOM resolve its own dependency. An alias here
  // would mask an ignored override or a second copy nested under React DOM.
  const { metafile } = esbuild.buildSync({
    ...common,
    metafile: true,
    stdin: {
      contents: fs.readFileSync(entry, 'utf8'),
      loader: 'jsx',
      resolveDir: install,
    },
  });
  const resolved = new Set();
  for (const [name, input] of Object.entries(metafile.inputs)) {
    if (!name.includes('/react-dom/')) continue;
    for (const dep of input.imports) {
      if (dep.original === 'scheduler') resolved.add(fs.realpathSync(dep.path));
    }
  }
  const expected = path.join(
    fs.realpathSync(install),
    'node_modules/scheduler/index.cjs',
  );
  assert.deepEqual([...resolved], [fs.realpathSync(expected)]);
  assert.equal(
    require(path.join(path.dirname(expected), 'package.json')).name,
    'vscheduler',
  );
  assert.deepEqual(
    fs.readFileSync(expected),
    fs.readFileSync(
      path.resolve(__dirname, '../../packages/vscheduler/index.cjs'),
    ),
  );
  console.log(
    'React DOM resolved the installed vscheduler without a bundler alias',
  );
}
