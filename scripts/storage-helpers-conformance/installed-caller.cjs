'use strict';
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const dir = path.resolve(process.argv[2]);
// Isolate callers that instrument imports for call counts.
for (const check of [
  'cloud-utils-conformance/installed.cjs',
  'duplexify-conformance/installed.cjs',
  'mime-conformance/callers.cjs',
  'base64-js-conformance/google-auth.cjs',
  'deep-equal-conformance/admin.cjs',
  'deep-equal-conformance/ajv.cjs',
  'deep-equal-conformance/callers.cjs',
]) {
  const result = execFileSync(process.execPath, [path.resolve(__dirname, '..', check), dir], {
    cwd: dir,
    env: {...process.env, VPM_FUNCTIONS_HOST: dir},
    timeout: 30000,
    encoding: 'utf8',
  });
  console.log(check, result.trim());
}
