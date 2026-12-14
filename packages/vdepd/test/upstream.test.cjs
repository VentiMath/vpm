'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const entry = process.env.VPM_DEPD_ENTRY || path.resolve(__dirname, '..');
for (const [label, file] of [['control', require.resolve('./fixtures/depd-2.0.0.cjs')], ['VPM', require.resolve(entry)]]) {
  test('depd 2.0.0 original Node suite / ' + label, () => {
    // Run in isolation. This suite replaces process.stderr and changes process flags.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vpm-depd-'));
    try {
      fs.writeFileSync(path.join(dir, 'index.js'), 'module.exports = require(' + JSON.stringify(file) + ')');
      for (const {file, upstreamPath} of require('../PROVENANCE.json').fixtures) {
        if (!upstreamPath.startsWith('test/') || upstreamPath === 'test/browserify.js') continue;
        let source = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
        // Use built-ins for the old Buffer shim and the unused coverage UID.
        source = source.replace("require('safe-buffer')", "require('node:buffer')")
          .replace("require('uid-safe').sync", "require('node:crypto').randomUUID")
          .replace('this.timeout(5000)', '');
        // JSC identifies eval by a file URL and unnamed exports by location.
        // Only the upstream control omits function owners on Bun.
        if (process.versions.bun && upstreamPath === 'test/test.js') {
          source = source.replace("stderr.indexOf('<anonymous>:1:')", "stderr.indexOf('test.js:1:')")
            .replaceAll("stderr.indexOf(' exports.automsg ')", "stderr.indexOf(' <anonymous@')");
          if (label === 'control') source = source.replaceAll("' thefn.propautomsg '", "' propautomsg '");
        }
        const target = path.join(dir, upstreamPath);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, source);
      }
      const runner = `
        const t = require('node:test');
        Object.assign(globalThis, {describe:t.describe, before:t.before, after:t.after, beforeEach:t.beforeEach, afterEach:t.afterEach,
          it: (name, fn) => t.it(name, fn.length ? () => new Promise((resolve,reject) => fn(err => err ? reject(err) : resolve())) : fn)});
        require('./test/test.js');`;
      fs.writeFileSync(path.join(dir,'suite.test.cjs'), runner);
      const result = spawnSync(process.execPath, [process.versions.bun ? 'test' : '--test', './suite.test.cjs'], {
        cwd: dir, encoding: 'utf8', env: {...process.env, NODE_TEST_CONTEXT: undefined, FORCE_COLOR: '0'},
      });
      const log = result.stdout + result.stderr;
      assert.equal(result.status, 0, log);
      assert.match(log, /(?:pass 89\b|89 pass\b)/, log);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
