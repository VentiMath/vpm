'use strict';
const cp = require('node:child_process');
const windows = process.platform === 'win32';
let prepareWindows;
function argumentsFor(command, args, options) {
  if (args && !Array.isArray(args)) { options = args; args = undefined; }
  const argv = args ? args.slice() : [];
  const settings = {...options};
  if (!windows || settings.shell) return {command, args:argv, options:settings};
  prepareWindows ??= require('./windows.cjs').prepare;
  return prepareWindows(command, argv, settings);
}
function spawn(command, args, options) {
  const invocation = argumentsFor(command, args, options);
  return cp.spawn(invocation.command, invocation.args, invocation.options);
}
function spawnSync(command, args, options) {
  const invocation = argumentsFor(command, args, options);
  return cp.spawnSync(invocation.command, invocation.args, invocation.options);
}
// The current named API and the callable convention used by Ionic/foreground-child.
module.exports = Object.assign(spawn, {spawn, spawnSync, sync:spawnSync});
