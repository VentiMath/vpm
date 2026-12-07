'use strict';
const tty = require('node:tty');
const util = require('node:util');
const inspectOpts = {};
for (const key of Object.keys(process.env)) {
  if (key.slice(0, 6).toLowerCase() !== 'debug_') continue;
  const name = key.slice(6).toLowerCase().replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  const value = process.env[key];
  inspectOpts[name] = /^(yes|on|true|enabled)$/i.test(value) ? true : /^(no|off|false|disabled)$/i.test(value) ? false : value === 'null' ? null : Number(value);
}
// Palette values are compatibility data, retained from debug 4.4.3.
const extended = [20,21,26,27,32,33,38,39,40,41,42,43,44,45,56,57,62,63,68,69,74,75,76,77,78,79,80,81,92,93,98,99,112,113,128,129,134,135,148,149,160,161,162,163,164,165,166,167,168,169,170,171,172,173,178,179,184,185,196,197,198,199,200,201,202,203,204,205,206,207,208,209,214,215,220,221];
const debug = require('./common')({
  inspectOpts,
  colors: typeof process.stderr.hasColors === 'function' && process.stderr.hasColors(256) ? extended : [6, 2, 3, 4, 5, 1],
  useColors() { return 'colors' in inspectOpts ? Boolean(inspectOpts.colors) : tty.isatty(process.stderr.fd); },
  init(logger) { logger.inspectOpts = {...inspectOpts}; },
  save(value) { if (value) process.env.DEBUG = value; else delete process.env.DEBUG; },
  load() { return process.env.DEBUG; },
  destroy: util.deprecate(() => {}, 'Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.'),
  formatArgs(args) {
    if (!this.useColors) {
      args[0] = (inspectOpts.hideDate ? '' : new Date().toISOString() + ' ') + this.namespace + ' ' + args[0];
      return;
    }
    const tone = '\x1b[3' + (this.color < 8 ? this.color : '8;5;' + this.color);
    const prefix = '  ' + tone + ';1m' + this.namespace + ' \x1b[0m';
    args[0] = prefix + args[0].split('\n').join('\n' + prefix);
    args.push(tone + 'm+' + debug.humanize(this.diff) + '\x1b[0m');
  },
  log(...args) { return process.stderr.write(util.formatWithOptions(inspectOpts, ...args) + '\n'); },
});
for (const [specifier, compact] of [['o', true], ['O', false]]) debug.formatters[specifier] = function (value) {
  this.inspectOpts.colors = this.useColors;
  const result = util.inspect(value, this.inspectOpts);
  return compact ? result.split('\n').map(line => line.trim()).join(' ') : result;
};
module.exports = debug;
