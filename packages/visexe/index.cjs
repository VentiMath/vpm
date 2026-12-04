'use strict';
const fs = require('node:fs');

function allowed(stat, file, options, windows) {
  if (!stat.isFile()) return false;
  if (windows) {
    const extensions = options.pathExt ?? process.env.PATHEXT ?? '';
    const lower = file.toLowerCase();
    // PATHEXT is a Windows list, including when explicitly used on POSIX.
    for (const extension of extensions.split(';')) {
      if (!extension || lower.endsWith(extension.toLowerCase())) return true;
    }
    return false;
  }
  // Evaluate the common other/owner cases before querying supplementary groups.
  // Membership is checked directly; no Set is allocated per filesystem lookup.
  const bits = stat.mode & 0o111;
  if (!bits) return false;
  if (bits & 1) return true;
  const uid = options.uid ?? process.getuid?.();
  if (uid === 0 || (bits & 0o100 && uid === stat.uid)) return true;
  if (!(bits & 0o010)) return false;
  const gid = options.gid ?? process.getgid?.();
  if (gid === stat.gid) return true;
  const groups = options.groups ?? process.getgroups?.() ?? [];
  return groups.includes(stat.gid);
}
function implementation(windows) {
  function sync(file, options = {}) {
    try { return allowed(fs.statSync(file), file, options, windows); }
    catch (error) {
      if (options.ignoreErrors || error.code === 'EACCES') return false;
      throw error;
    }
  }
  function isexe(file, options = {}, callback) {
    if (typeof options === 'function') { callback = options; options = {}; }
    const pending = new Promise((resolve, reject) => {
      fs.stat(file, (error, stat) => {
        if (error) {
          if (options.ignoreErrors || error.code === 'EACCES') resolve(false);
          else reject(error);
          return;
        }
        try { resolve(allowed(stat, file, options, windows)); }
        catch (failure) { if (options.ignoreErrors) resolve(false); else reject(failure); }
      });
    });
    if (!callback) return pending;
    pending.then(value => callback(null, value), error => callback(error));
  }
  return {isexe, sync};
}
const posix = implementation(false), win32 = implementation(true);
const selected = process.platform === 'win32' ? win32 : posix;
// Current named API, plus a callable CJS export for older build-tool callers.
module.exports = Object.assign(selected.isexe, selected, {posix, win32});
