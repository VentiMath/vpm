'use strict';
// Independent logger state and argument dispatch; preserves VPM-owned matching.
const humanize = require('vms');

// Compile literal chunks once. Only '*' is special; punctuation stays literal.
// Reserve an anchored suffix before scanning the middle, so a greedy match
// cannot consume the only occurrence that satisfies the suffix.
function compile(template) {
  if (!template.includes('*')) return name => name === template;
  const chunks = template.split('*');
  const prefix = chunks.shift();
  const suffix = chunks.pop();
  const middle = chunks.filter(Boolean);
  return name => {
    if (!name.startsWith(prefix) || !name.endsWith(suffix)) return false;
    let position = prefix.length;
    const end = name.length - suffix.length;
    if (position > end) return false;
    for (const chunk of middle) {
      const found = name.indexOf(chunk, position);
      if (found === -1 || found + chunk.length > end) return false;
      position = found + chunk.length;
    }
    return true;
  };
}

function applyFormatters(factory, logger, args) {
  const text = args[0];
  if (!text.includes('%')) return;
  let output = '', from = 0, argument = 0;
  for (let at = text.indexOf('%'); at !== -1; at = text.indexOf('%', from)) {
    const code = text.charCodeAt(at + 1);
    output += text.slice(from, at);
    if (code === 37) { output += '%'; from = at + 2; continue; }
    if (!(code >= 65 && code <= 90 || code >= 97 && code <= 122)) {
      output += '%'; from = at + 1; continue;
    }
    argument++;
    const formatter = factory.formatters[text[at + 1]];
    if (typeof formatter === 'function') {
      output += formatter.call(logger, args[argument]);
      args.splice(argument, 1); argument--;
    } else output += text.slice(at, at + 2);
    from = at + 2;
  }
  args[0] = output + text.slice(from);
}

module.exports = function setup(adapter) {
  let revision = 0;
  let state = {raw: '', names: Object.freeze([]), skips: Object.freeze([]), allow: [], deny: []};
  function factory(namespace) {
    if (typeof namespace !== 'string') throw new TypeError('namespace must be a string');
    let forced = null, seen = -1, seenName, allowed = false, tick;
    function logger(...args) {
      if (!logger.enabled) return;
      const now = performance.now();
      logger.diff = tick === undefined ? 0 : Math.max(0, Math.round(now - tick));
      tick = now; logger.prev = logger.curr; logger.curr = Date.now();
      args[0] = factory.coerce(args[0]);
      if (typeof args[0] !== 'string') args.unshift('%O');
      applyFormatters(factory, logger, args);
      factory.formatArgs.call(logger, args);
      (logger.log || factory.log).apply(logger, args);
    }
    Object.assign(logger, {namespace, useColors: factory.useColors(), color: factory.selectColor(namespace), destroy: factory.destroy});
    Object.defineProperty(logger, 'enabled', {
      enumerable: true,
      get() {
        if (forced !== null) return forced;
        if (seen !== revision || seenName !== logger.namespace) {
          allowed = factory.enabled(logger.namespace); seen = revision; seenName = logger.namespace;
        }
        return allowed;
      },
      set(value) {
        if (value !== null && typeof value !== 'boolean') throw new TypeError('enabled must be a boolean or null');
        forced = value;
      },
    });
    logger.extend = (suffix, delimiter = ':') => {
      if (typeof suffix !== 'string' || typeof delimiter !== 'string') throw new TypeError('namespace suffix and delimiter must be strings');
      const child = factory(logger.namespace + delimiter + suffix);
      child.log = logger.log;
      return child;
    };
    if (typeof factory.init === 'function') factory.init(logger);
    return logger;
  }
  Object.assign(factory, adapter, {
    default: factory, debug: factory, humanize, formatters: Object.create(null),
    coerce: value => value instanceof Error ? value.stack || value.message : value,
    enable(value = '') {
      if (typeof value !== 'string') throw new TypeError('namespaces must be a string');
      const names = [], skips = [];
      for (const token of value.split(/[\s,]+/)) if (token) {
        if (token[0] === '-') skips.push(token.slice(1)); else names.push(token);
      }
      const next = {raw: value, names: Object.freeze(names), skips: Object.freeze(skips), allow: names.map(compile), deny: skips.map(compile)};
      factory.save(value); // A failed save must not partially publish new filters.
      state = next; revision++;
    },
    disable() {
      const previous = state.names.concat(state.skips.map(name => '-' + name)).join(',');
      factory.enable(''); return previous;
    },
    enabled(name) {
      if (typeof name !== 'string') throw new TypeError('namespace must be a string');
      for (const match of state.deny) if (match(name)) return false;
      for (const match of state.allow) if (match(name)) return true;
      return false;
    },
    selectColor(name) {
      let hash = 0;
      for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
      return factory.colors[Math.abs(hash) % factory.colors.length];
    },
  });
  Object.defineProperties(factory, {
    namespaces: {enumerable: true, get: () => state.raw},
    names: {enumerable: true, get: () => state.names},
    skips: {enumerable: true, get: () => state.skips},
  });
  factory.enable(factory.load());
  return factory;
};
