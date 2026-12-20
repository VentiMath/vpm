'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {root, compiler} = require('../platform-types.cjs');
const checkInstalled = require('./installed.cjs');

const pkg = path.join(root, 'packages/vtype-fest');
const fixture = fs.readFileSync(path.join(pkg, 'test/types.ts'), 'utf8');
const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'vpm-type-fest-')));
const run = (bin, args, cwd) => execFileSync(bin, args, {
  cwd, encoding: 'utf8', timeout: 60000, env: {
    ...process.env, npm_config_cache: path.join(work, 'npm-cache'),
    BUN_INSTALL_CACHE_DIR: path.join(work, 'bun-cache'),
  }
});

try {
  const controls = path.join(work, 'controls');
  fs.mkdirSync(controls);
  fs.symlinkSync(path.join(__dirname, 'node_modules'), path.join(controls, 'node_modules'), 'junction');
  checkInstalled.check(controls, fixture.replaceAll('vtype-fest', 'type-fest-app'), 'type-fest 4.40.0');
  // Pin the reasons why silently upgrading the two app entry points is unsafe.
  checkInstalled.check(controls, `import type {PartialDeep} from 'type-fest';
// @ts-expect-error Type-fest 6 does not expose this app entry point
import type {PartialDeep as Legacy} from 'type-fest/source/partial-deep';
type Note = {title:string; settings:{visible:boolean}};
const recursive: PartialDeep<Note[]> = [{settings:{}}];
// @ts-expect-error 6 defaults to defined elements
const sparse: PartialDeep<Note[]> = [undefined];
// @ts-expect-error 4.x array semantics can be requested explicitly
const complete: PartialDeep<Note[],{recurseIntoArrays:false}> = [{}];
`, 'type-fest 6.0.3 differences');

  const [archive] = JSON.parse(run('npm', ['pack', pkg, '--ignore-scripts', '--offline', '--json'], work));
  assert.deepEqual(archive.files.map(f => f.path).sort(), [
    'LICENSE', 'PROVENANCE.json', 'README.md', 'index.d.ts', 'package.json', 'source/partial-deep.d.ts',
  ]);
  for (const manager of ['npm', 'bun']) {
    const dir = path.join(work, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      name: 'vpm-consumer', private: true, dependencies: {'vtype-fest': 'file:../' + archive.filename},
    }));
    const flags = ['--ignore-scripts', '--offline'];
    run(manager, ['install', ...flags], dir);
    run(manager, manager === 'npm' ? ['ci', ...flags] : ['install', '--frozen-lockfile', ...flags], dir);
    checkInstalled(dir);
    console.log(manager + ' clean and locked installs, ' + archive.size + ' bytes, TS ' + compiler().version);
  }
} finally {
  fs.rmSync(work, {recursive: true, force: true});
}
