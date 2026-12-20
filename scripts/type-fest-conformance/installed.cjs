'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {root, compile, clean} = require('../platform-types.cjs');

const pkg = path.join(root, 'packages/vtype-fest');
const fixture = fs.readFileSync(path.join(pkg, 'test/types.ts'), 'utf8');

function check(dir, source, name) {
  for (const [mode, ext] of [['NodeNext', 'mts'], ['NodeNext', 'cts'], ['Bundler', 'ts']]) {
    const file = path.join(dir, 'consumer.' + ext);
    // The app's extensionless path works in Bundler and CJS. Upstream
    // 4.x ESM needs the explicit suffix. VPM exports the exact app spelling.
    const consumer = ext === 'mts' && name === 'type-fest 4.40.0'
      ? source.replace('type-fest-app/source/partial-deep', 'type-fest-app/source/partial-deep.js')
      : source;
    for (const exact of [false, true]) {
      fs.writeFileSync(file, consumer + '\n' +
        (exact ? '// @ts-expect-error omitted fields differ from explicit undefined\n' : '') +
        'const distinction: PartialDeep<{id: number}> = {id: undefined};\n');
      const result = compile({
        compilerOptions: {
          module: mode === 'Bundler' ? 'ESNext' : 'NodeNext', moduleResolution: mode,
          strict: true, exactOptionalPropertyTypes: exact, target: 'ESNext', lib: ['ESNext'],
          types: [], skipLibCheck: false, noEmit: true, verbatimModuleSyntax: true,
        },
        files: [file],
      });
      clean(result);
      if (name === 'vtype-fest') {
        const own = result.files.filter(f => f.split(path.sep).includes('vtype-fest'));
        assert.equal(own.length, 2);
        assert.ok(own.every(f => f.startsWith(dir + path.sep)), 'must use installed declarations');
        assert.doesNotMatch(result.files.join('\n').replaceAll(path.sep, '/'), /\/(type-fest(-app)?|tagged-tag|@types)\/|lib\.dom\./);
      }
    }
  }
  console.log(name + ' passed six strict consumer configurations.');
}

module.exports = function checkInstalled(dir) {
  check(dir, fixture, 'vtype-fest');
};
module.exports.check = check;
