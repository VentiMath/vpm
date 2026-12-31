'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { compile, clean } = require('../platform-types.cjs');
const source = path.resolve(__dirname, '../../packages/vqs');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vqs-site-'));
function run(cwd, bin, args, env) {
  return execFileSync(bin, args, {
    cwd, encoding: 'utf8', timeout: 90000,
    env: { ...process.env, npm_config_cache: path.join(temp, 'cache'),
      BUN_INSTALL_CACHE_DIR: path.join(temp, 'bun-cache'), ...env }
  });
}
try {
  const [archive] = JSON.parse(run(temp, 'npm', ['pack', source, '--ignore-scripts', '--json']));
  assert(archive.files.every(f => !/^(node_modules|bench|test)\//.test(f.path)));
  for (const manager of ['npm', 'bun']) {
    const dir = path.join(temp, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      private: true, dependencies: { vqs: 'file:../' + archive.filename }
    }));
    for (const ext of ['mts', 'cts']) {
      fs.copyFileSync(path.join(source, 'test/types.ts'), path.join(dir, 'consumer.' + ext));
    }
    const npm = manager === 'npm';
    const lock = path.join(dir, npm ? 'package-lock.json' : 'bun.lock');
    const flags = ['--offline', '--ignore-scripts', ...(npm ? ['--no-audit', '--no-fund'] : [])];
    const entry = path.join(dir, 'node_modules/vqs');
    let bytes;
    for (const frozen of [false, true]) {
      if (frozen) fs.rmSync(path.join(dir, 'node_modules'), { recursive: true });
      run(dir, manager, [...(frozen ? npm ? ['ci'] : ['install', '--frozen-lockfile'] : ['install']), ...flags]);
      bytes ??= fs.readFileSync(lock);
      assert.deepEqual(fs.readFileSync(lock), bytes);
      for (const absent of ['qs', '@types/qs']) assert(!fs.existsSync(path.join(dir, 'node_modules', absent)));
      for (const runtime of ['node', 'bun']) {
        const env = { VPM_QS_ENTRY: entry };
        run(dir, runtime, [path.join(__dirname, 'check.cjs')], env);
        run(dir, runtime, ['--input-type=module', '-e',
          "import qs, { parse } from 'vqs'; if (parse !== qs.parse || parse('?a=1', {ignoreQueryPrefix:true}).a !== '1') throw Error('entry point')"]);
      }
      for (const mode of ['NodeNext', 'Bundler']) {
        const result = compile({
          compilerOptions: {
            strict: true, noEmit: true, target: 'ES2022', types: [], lib: ['ES2022'],
            module: mode === 'NodeNext' ? mode : 'ESNext', moduleResolution: mode,
            esModuleInterop: true, skipLibCheck: false
          },
          files: (mode === 'NodeNext' ? ['mts', 'cts'] : ['mts']).map(ext => path.join(dir, 'consumer.' + ext))
        });
        clean(result);
        const loaded = result.files.filter(file => file.endsWith('/vqs/index.d.ts'));
        assert.deepEqual(loaded.map(file => fs.realpathSync(file)), [fs.realpathSync(path.join(entry, 'index.d.ts'))]);
        assert(!result.files.some(file => file.includes('/@types/qs/')));
      }
    }
    console.log(manager, 'clean and frozen vqs archives passed on Node and Bun with bundled types');
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
