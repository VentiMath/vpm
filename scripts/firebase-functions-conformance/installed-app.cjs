'use strict';
// Compare two built consumers without writing into either install or deploying.
// node installed-app.cjs <baseline-functions> <candidate-functions> [more candidates...]
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const {createRequire} = require('node:module');
const os = require('node:os');
const path = require('node:path');

function checkPeers(dir) {
  const app = createRequire(path.join(dir, 'package.json'));
  const functions = createRequire(app.resolve('vfirebase-functions/v2/https'));
  const admin = createRequire(app.resolve('vfirebase-admin/app'));
  const storage = createRequire(admin.resolve('vgoogle-cloud-storage'));
  const firestore = createRequire(admin.resolve('vgoogle-cloud-firestore'));
  assert.equal(functions('vfirebase-admin/app'), app('vfirebase-admin/app'), 'duplicate Admin registry');
  assert.equal(admin('vgoogle-cloud-storage'), app('vgoogle-cloud-storage'), 'duplicate Storage client');
  for (const consumer of [storage, firestore]) {
    assert.equal(consumer('vgoogle-auth-library'), admin('vgoogle-auth-library'), 'duplicate Auth client');
  }
  assert.equal(functions('vcors/package.json').version, '2.8.6');
}

async function discover(dir, candidate, Delegate) {
  if (candidate) checkPeers(dir);
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'vpm-functions-'));
  const cwd = path.join(project, 'functions');
  const output = path.join(cwd, 'functions.yaml');
  const projectId = 'demo-runtime-check';
  const env = {
    PATH: process.env.PATH, HOME: project, GCLOUD_PROJECT: projectId,
    FIREBASE_CONFIG: JSON.stringify({projectId, storageBucket: projectId + '.appspot.com'}),
    FUNCTIONS_MANIFEST_OUTPUT_PATH: output,
  };
  try {
    fs.mkdirSync(cwd);
    fs.copyFileSync(path.join(dir, 'package.json'), path.join(cwd, 'package.json'));
    fs.cpSync(path.join(dir, 'lib'), path.join(cwd, 'lib'), {recursive: true});
    fs.symlinkSync(path.join(dir, 'node_modules'), path.join(cwd, 'node_modules'), 'junction');
    // Use the installed command. A missing bin link or a conflicting upstream SDK
    // must fail here even if invoking the bin file by its absolute path would work.
    const bin = path.join(cwd, 'node_modules/.bin/firebase-functions');
    // The baseline can already be on VPM after the Firebase SDK cutover.
    // Check what it declares rather than presuming the old bin is installed.
    const dependencies = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'))).dependencies;
    const hosts = ['firebase-functions', 'vfirebase-functions'].filter(name => Object.hasOwn(dependencies, name));
    assert.equal(hosts.length, 1, 'expected one direct Functions SDK');
    const [sdk] = hosts;
    if (candidate) assert.equal(sdk, 'vfirebase-functions');
    const entry = path.join(cwd, 'node_modules', sdk, 'lib/bin/firebase-functions.js');
    assert.equal(fs.realpathSync(bin), fs.realpathSync(entry));
    execFileSync(bin, ['.'], {cwd, env, timeout: 30000});
    const manifest = JSON.parse(fs.readFileSync(output, 'utf8'));
    const count = Object.keys(manifest.endpoints).length;
    assert.ok(count > 0, 'empty manifest');
    if (!Delegate) return {manifest};
    const cli = new Delegate(projectId, project, cwd, 'nodejs24');
    if (candidate) await cli.validate();
    const build = await cli.discoverBuild({}, env);
    assert.equal(Object.keys(build.endpoints).length, count);
    return {manifest, build};
  } finally {
    fs.rmSync(project, {recursive: true, force: true});
  }
}

async function main() {
  const [control, ...candidates] = process.argv.slice(2).map(dir => path.resolve(dir));
  assert.ok(control && candidates.length, 'Pass a built control and at least one built VPM consumer');
  const tools = process.env.FIREBASE_TOOLS_DIR;
  const Delegate = tools && require(path.resolve(tools, 'lib/deploy/functions/runtimes/node')).Delegate;
  const expected = await discover(control, false, Delegate);
  for (const dir of candidates) {
    const actual = await discover(dir, true, Delegate);
    assert.deepEqual(actual, expected);
    const {endpoints, params} = actual.manifest;
    console.log('Installed SDKs matched %d endpoints, %d parameters and all manifest fields%s.',
      Object.keys(endpoints).length, params?.length ?? 0, Delegate ? ' including Firebase CLI discovery' : '');
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
