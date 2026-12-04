'use strict';
const path = require('node:path');
const {fileURLToPath} = require('node:url');
const {readFileSync} = require('node:fs');
const separator = path.sep;
const installed = separator + 'node_modules' + separator;
const compiled = separator + 'dist' + separator;
const store = '.store' + separator;
const contents = separator + 'package' + separator;

function findPackageJson(from, pathFromSrc = '../package.json') {
  const filename = typeof from === 'string' && !from.startsWith('file://') ? from : fileURLToPath(from);
  // Resolve lexical segments first, so relative paths and Windows slash styles
  // have the same package boundaries as their absolute normalized equivalents.
  const directory = path.resolve(path.dirname(filename));
  const scan = directory.endsWith(separator) ? directory : directory + separator;
  const boundary = scan.lastIndexOf(installed);
  if (boundary >= 0) {
    const start = boundary + installed.length;
    let end;
    if (scan.startsWith(store, start)) {
      const packageAt = scan.indexOf(contents, start + store.length);
      if (packageAt < 0) {
        const error = new TypeError('Installed .store path has no package directory');
        error.code = 'ERR_INVALID_ARG_VALUE';
        throw error;
      }
      end = packageAt + contents.length - 1;
    } else {
      end = scan.indexOf(separator, start);
      if (scan[start] === '@' && end >= 0) end = scan.indexOf(separator, end + 1);
      if (end < 0 || end === start) throw new TypeError('Installed path has no complete package name');
    }
    return scan.slice(0, end + 1) + 'package.json';
  }
  const dist = scan.lastIndexOf(compiled);
  if (dist >= 0) return scan.slice(0, dist + 1) + 'package.json';
  return path.resolve(directory, pathFromSrc);
}
function loadPackageJson(from, pathFromSrc) {
  // No module/JSON cache: edits, missing files and parse failures remain visible.
  return JSON.parse(readFileSync(findPackageJson(from, pathFromSrc), 'utf8'));
}
module.exports = {findPackageJson, loadPackageJson};
