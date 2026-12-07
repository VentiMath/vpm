'use strict';
// Independent console adapter. Palette values retain debug 4.4.3 compatibility.
const colors = ["#0000CC", "#0000FF", "#0033CC", "#0033FF", "#0066CC", "#0066FF", "#0099CC", "#0099FF", "#00CC00", "#00CC33", "#00CC66", "#00CC99", "#00CCCC", "#00CCFF", "#3300CC", "#3300FF", "#3333CC", "#3333FF", "#3366CC", "#3366FF", "#3399CC", "#3399FF", "#33CC00", "#33CC33", "#33CC66", "#33CC99", "#33CCCC", "#33CCFF", "#6600CC", "#6600FF", "#6633CC", "#6633FF", "#66CC00", "#66CC33", "#9900CC", "#9900FF", "#9933CC", "#9933FF", "#99CC00", "#99CC33", "#CC0000", "#CC0033", "#CC0066", "#CC0099", "#CC00CC", "#CC00FF", "#CC3300", "#CC3333", "#CC3366", "#CC3399", "#CC33CC", "#CC33FF", "#CC6600", "#CC6633", "#CC9900", "#CC9933", "#CCCC00", "#CCCC33", "#FF0000", "#FF0033", "#FF0066", "#FF0099", "#FF00CC", "#FF00FF", "#FF3300", "#FF3333", "#FF3366", "#FF3399", "#FF33CC", "#FF33FF", "#FF6600", "#FF6633", "#FF9900", "#FF9933", "#FFCC00", "#FFCC33"];
let storage;
try { storage = localStorage; } catch {}
let warned = false;
function useColors() {
  const host = typeof window === 'object' && window;
  if (host?.process && (host.process.type === 'renderer' || host.process.__nwjs)) return true;
  const agent = typeof navigator === 'object' ? String(navigator.userAgent || '').toLowerCase() : '';
  if (/(edge|trident)\/[0-9]+/.test(agent)) return false;
  const style = typeof document === 'object' && document.documentElement?.style;
  const firefox = /firefox\/(\d+)/.exec(agent);
  return Boolean(style?.WebkitAppearance || host?.console?.firebug ||
    host?.console?.exception && host?.console?.table || firefox && Number(firefox[1]) >= 31 || /applewebkit\/\d+/.test(agent));
}
let debug;
debug = require('./common')({
  colors, storage, useColors,
  log: typeof console.debug === 'function' ? console.debug : typeof console.log === 'function' ? console.log : () => {},
  destroy() {
    if (warned) return;
    warned = true;
    console.warn('Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.');
  },
  save(value) {
    try { const target = debug ? debug.storage : storage; if (value) target.setItem('debug', value); else target.removeItem('debug'); } catch {}
  },
  load() {
    let value;
    try { const target = debug ? debug.storage : storage; value = target?.getItem('debug') || target?.getItem('DEBUG'); } catch {}
    if (!value && typeof process !== 'undefined') value = process.env?.DEBUG;
    return value || undefined;
  },
  formatArgs(args) {
    const prefix = this.namespace + (this.useColors ? ' %c' : ' ');
    args[0] = (this.useColors ? '%c' : '') + prefix + args[0] + (this.useColors ? '%c ' : ' ') + '+' + debug.humanize(this.diff);
    if (!this.useColors) return;
    const color = 'color: ' + this.color;
    args.splice(1, 0, color, 'color: inherit');
    let argument = 0, lastColor = 0;
    for (let i = 0; i < args[0].length - 1; i++) {
      if (args[0][i] !== '%') continue;
      const code = args[0].charCodeAt(++i);
      if (code === 37) continue;
      if (code >= 65 && code <= 90 || code >= 97 && code <= 122) {
        argument++;
        if (code === 99) lastColor = argument;
      }
    }
    args.splice(lastColor, 0, color);
  },
});
debug.formatters.j = value => {
  try { return JSON.stringify(value); } catch (error) { return '[UnexpectedJSONParseError]: ' + error.message; }
};
module.exports = debug;
