'use strict';
const fs = require('node:fs');
const path = require('node:path').win32;
const {fileURLToPath} = require('node:url');
const pathKey = require('vpath-key');
const shebangCommand = require('vshebang-command');

function invalid(message) {
  const error = new TypeError(message);
  error.code = 'ERR_INVALID_ARG_VALUE';
  throw error;
}
function validateCommand(command) {
  if (/[\r\n"^%]/.test(command) || /[.\s]$/.test(command)) {
    invalid('Windows command paths cannot contain CR, LF, quotes, ^ or %, or end in a dot or whitespace');
  }
}
// Encode the Microsoft CRT argument first, then the surrounding cmd.exe layer.
// Token runs are scanned once, avoiding quadratic backslash/quote expressions.
function quote(value, batch) {
  const text = String(value);
  if (/[\r\n]/.test(text)) invalid('Arguments passed through cmd.exe cannot contain CR or LF');
  const parts = ['"'];
  let i = 0;
  while (i < text.length) {
    if (text[i] === '\\') {
      let end = i + 1;
      while (text[end] === '\\') end++;
      const doubled = end === text.length || text[end] === '"';
      parts.push('\\'.repeat((end - i) * (doubled ? 2 : 1)));
      i = end;
    } else if (text[i] === '"') {
      parts.push(batch ? '""' : '\\"');
      i++;
    } else {
      let end = i + 1;
      while (end < text.length && text[end] !== '\\' && text[end] !== '"') end++;
      parts.push(text.slice(i, end));
      i = end;
    }
  }
  parts.push('"');
  let encoded = parts.join('');
  if (!batch) encoded = encoded.replace(/[()[\]!^"`<>&|;, *?]/g, character => '^' + character);
  return encoded.replace(/%/g, '%%cd:~,%');
}
function childDirectory(options) {
  const cwd = options.cwd;
  if (cwd && typeof cwd === 'object' && typeof cwd.href === 'string' && typeof cwd.protocol === 'string') {
    return cwd.protocol === 'file:' ? fileURLToPath(cwd.href) : null;
  }
  return cwd ?? process.cwd();
}
function resolve(command, options) {
  const cwd = childDirectory(options);
  if (cwd === null) return undefined; // Let native spawn report the invalid URL.
  const env = options.env || process.env;
  const variable = Object.keys(env).find(key => key.toUpperCase() === 'PATHEXT');
  const extensions = ((variable && env[variable]) || process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';');
  const selectedPath = env[pathKey({env, platform:'win32'})] || process.env[pathKey({platform:'win32'})] || '';
  const folders = /[\\/]/.test(command) ? [''] : [cwd, ...selectedPath.split(';')];
  const suffixes = path.basename(command).includes('.') && extensions[0] !== '' ? ['', ...extensions] : extensions;
  // First try executable suffixes, then extensionless shebang scripts. Relative
  // directories are resolved against the child's cwd without process.chdir().
  for (const raw of [false, true]) for (let folder of folders) {
    if (folder.startsWith('"') && folder.endsWith('"')) folder = folder.slice(1, -1);
    const base = path.resolve(cwd, folder, command);
    for (const suffix of raw ? [''] : suffixes) {
      const file = base + suffix;
      const stat = fs.statSync(file, {throwIfNoEntry:false});
      if (!stat?.isFile()) continue;
      if (raw || extensions.some(extension => !extension || file.toLowerCase().endsWith(extension.toLowerCase()))) return file;
    }
  }
}
function readInterpreter(file) {
  const bytes = Buffer.allocUnsafe(150);
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const length = fs.readSync(fd, bytes, 0, bytes.length, 0);
    return shebangCommand(bytes.toString('utf8', 0, length));
  } catch { return null; }
  finally { if (fd !== undefined) { try { fs.closeSync(fd); } catch {} } }
}
function prepare(command, args, options) {
  validateCommand(command);
  const script = resolve(command, options);
  // Unknown programs go directly to native spawn. A cmd exit code of 1 is not
  // evidence of ENOENT, and shell built-ins require an explicit shell option.
  if (!script) return {command, args, options};
  let executable = script;
  const interpreter = readInterpreter(script);
  if (interpreter) {
    args.unshift(script);
    command = interpreter;
    executable = resolve(command, options);
  }
  for (const value of [script, command, executable]) if (value) validateCommand(value);
  if (!options.forceShell && /\.(exe|com)$/i.test(executable)) return {command, args, options};
  const batch = /\.(bat|cmd)$/i.test(executable);
  const target = batch ? executable : path.normalize(command);
  const line = ['"' + target + '"', ...args.map(value => quote(value, batch))].join(' ');
  return {
    command:process.env.comspec || 'cmd.exe',
    args:['/d', '/q', '/e:on', '/v:off', '/s', '/c', '"' + line + '"'],
    options:{...options, windowsVerbatimArguments:true},
  };
}
module.exports = {prepare, quote, resolve, readInterpreter, validateCommand};
