'use strict';
const path = require('node:path');
const executable = require('visexe');
// The plan stores only search configuration. Candidates remain lazy so a hit in
// the first directory does not construct paths for the rest of PATH.
function plan(command, options) {
  if (typeof command !== 'string') throw new TypeError('command must be a string');
  const windows = process.platform === 'win32';
  const paths = windows ? path.win32 : path.posix;
  const separator = options.delimiter ?? paths.delimiter;
  const direct = command.includes('/') || (windows && command.includes('\\'));
  const folders = direct ? [''] : (options.path ?? process.env.PATH ?? '').split(separator);
  if (windows && !direct) folders.unshift(process.cwd());
  let extensions = [''], check = {ignoreErrors: true};
  if (windows) {
    const list = options.pathExt || process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM';
    extensions = [];
    for (const ext of list.split(separator)) extensions.push(ext, ext.toLowerCase());
    if (command.includes('.') && extensions[0] !== '') extensions.unshift('');
    check = {ignoreErrors: true, pathExt: list.split(separator).join(';')};
  }
  return {command, folders, extensions, paths, check, api: windows ? executable.win32 : executable.posix};
}
function* candidates(search) {
  const {command, folders, extensions, paths} = search;
  for (let folder of folders) {
    if (folder.startsWith('"') && folder.endsWith('"')) folder = folder.slice(1, -1);
    const relative = !folder && (command.startsWith('./') || paths === path.win32 && command.startsWith('.\\')) ? command.slice(0, 2) : '';
    const base = relative + paths.join(folder, command);
    for (const extension of extensions) yield base + extension;
  }
}
function missing(command, options, found) {
  if (options.all && found.length) return found;
  if (options.nothrow) return null;
  const error = new Error('not found: ' + command);
  error.code = 'ENOENT';
  throw error;
}
function sync(command, options = {}) {
  const search = plan(command, options), found = [];
  for (const file of candidates(search)) {
    if (!search.api.sync(file, search.check)) continue;
    if (!options.all) return file;
    found.push(file);
  }
  return missing(command, options, found);
}
async function asyncLookup(command, options) {
  const search = plan(command, options), found = [];
  for (const file of candidates(search)) {
    if (!await search.api.isexe(file, search.check)) continue;
    if (!options.all) return file;
    found.push(file);
  }
  return missing(command, options, found);
}
function which(command, options = {}, callback) {
  if (typeof options === 'function') { callback = options; options = {}; }
  const pending = asyncLookup(command, options);
  if (!callback) return pending;
  pending.then(value => callback(null, value), error => callback(error));
}
module.exports = Object.assign(which, {sync});
