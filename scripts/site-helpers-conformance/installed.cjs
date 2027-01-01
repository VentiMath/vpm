'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { root, compile, clean } = require('../platform-types.cjs');

// The staged and published installs each have just one public dependency.
// Test the consumer's bare import as well as the larger comparison fixture.
module.exports = function check(dir, manager, run, name, fresh) {
  assert.ok(name === 'vlodash' || name === 'vqs');
  const lodash = name === 'vlodash';
  const entry = path.join(dir, 'node_modules', name);
  const fromSite = createRequire(path.join(dir, 'package.json'));
  assert.ok(fromSite.resolve(name).startsWith(entry + path.sep));
  const metadata = JSON.parse(
    fs.readFileSync(path.join(entry, 'package.json')),
  );
  for (const field of [
    'dependencies',
    'optionalDependencies',
    'peerDependencies',
  ])
    assert.deepEqual(metadata[field] ?? {}, {});
  for (const other of ['lodash', 'qs', '@types/lodash', '@types/qs'])
    assert.throws(() => fromSite.resolve(other + '/package.json'), {
      code: 'MODULE_NOT_FOUND',
    });
  const test = path.join(dir, 'consumer.mjs');
  fs.copyFileSync(path.join(__dirname, name + '.mjs'), test);
  for (const runtime of ['node', 'bun']) {
    run(runtime, [test], dir);
    if (fresh) continue;
    const script = path.resolve(
      __dirname,
      lodash
        ? '../lodash-conformance/check.cjs'
        : '../qs-conformance/check.cjs',
    );
    process.stdout.write(
      run(runtime, lodash ? [script, entry] : [script], dir, {
        VPM_QS_ENTRY: entry,
      }),
    );
  }
  if (fresh) return;
  for (const extension of ['cts', 'mts', 'ts']) {
    const bundler = extension === 'ts';
    const input = lodash && extension !== 'cts' ? 'import.mts' : 'types.ts';
    const file = path.join(dir, 'caller.' + extension);
    fs.copyFileSync(path.join(root, 'packages', name, 'test', input), file);
    const result = compile({
      compilerOptions: {
        module: bundler ? 'ESNext' : 'NodeNext',
        moduleResolution: bundler ? 'Bundler' : 'NodeNext',
        target: 'ESNext',
        lib: ['ESNext'],
        types: [],
        strict: true,
        skipLibCheck: false,
        noEmit: true,
      },
      files: [file],
    });
    clean(result);
    const loaded = result.files.filter((x) => x.split(path.sep).includes(name));
    assert.ok(
      loaded.length && loaded.every((x) => x.startsWith(entry + path.sep)),
    );
    const declarations = lodash
      ? ['index', 'isEqual'].map(
          (base) => base + '.d.' + (extension === 'cts' ? 'cts' : 'mts'),
        )
      : ['index.d.ts'];
    for (const filename of declarations)
      assert.ok(loaded.includes(path.join(entry, filename)), filename);
  }
  console.log(
    manager,
    name,
    'verified on Node and Bun with strict CJS, ESM and bundler types',
  );
};
