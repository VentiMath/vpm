'use strict';
const {EntityDecoder, COMMON_HTML, CURRENCY} = require('vnodable-entities');
const html = Object.freeze({...COMMON_HTML, ...CURRENCY});
const {name: valid} = require('vxml-naming');
const {isUnsafe, XML, HTML} = require('vis-unsafe');

const defaults = Object.freeze({
  enabled: true,
  maxEntitySize: 10000,
  maxExpansionDepth: 10000,
  maxTotalExpansions: Infinity,
  maxExpandedLength: 100000,
  maxEntityCount: 1000,
  allowedTags: null,
  tagFilter: null,
  appliesTo: 'all',
});
function settings(option) {
  if (option == null || option === true) return defaults;
  const limits = {...defaults, ...(option === false ? {enabled: false} : option)};
  for (const [key, value] of Object.entries(limits)) {
    if (key.startsWith('max') && value !== Infinity && !(Number.isSafeInteger(value) && value > 0))
      throw new RangeError('Invalid ' + key);
    if (Array.isArray(value)) limits[key] = Object.freeze(value.slice());
  }
  return Object.freeze(limits);
}
function create(o) {
  const {maxTotalExpansions, maxExpandedLength, appliesTo} = o.processEntities;
  return (
    o.entityDecoder ||
    new EntityDecoder({
      namedEntities: o.htmlEntities === true ? html : o.htmlEntities || undefined,
      numericAllowed: !!o.htmlEntities,
      limit: {maxTotalExpansions, maxExpandedLength, applyLimitsTo: appliesTo},
    })
  );
}
function register(name, value) {
  if (typeof name !== 'string' || typeof value !== 'string')
    throw new TypeError('Entity names and values must be strings');
  if (/[&;]/.test(name))
    throw new Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'");
  if (value.includes('&')) throw new Error("Entity value can't have '&'");
  if (!valid(name)) throw new Error('Invalid entity name: ' + name);
}
// Consume declarations as units. Never scan inside a quoted literal for a
// second declaration. External identifiers are inert and never resolved.
function declarations(body, limits) {
  const map = Object.create(null);
  let count = 0;
  for (let i = 0; i < body.length; ) {
    if (body.startsWith('<!--', i)) {
      const end = body.indexOf('-->', i + 4);
      if (end < 0) throw new SyntaxError('Unclosed DOCTYPE');
      i = end + 3;
    } else if (body[i] === '"' || body[i] === "'") {
      i = body.indexOf(body[i], i + 1) + 1;
      if (!i) throw new SyntaxError('Unclosed DOCTYPE');
    } else if (body.startsWith('<!ENTITY', i) && /\s/.test(body[i + 8])) {
      i += 8;
      while (/\s/.test(body[i])) i++;
      const start = i;
      while (i < body.length && !/[\s>]/.test(body[i])) i++;
      const key = body.slice(start, i);
      if (key === '%') continue;
      if (!valid(key)) throw new SyntaxError('Invalid entity name ' + key);
      while (/\s/.test(body[i])) i++;
      if (body.startsWith('SYSTEM', i) || body.startsWith('PUBLIC', i))
        throw new Error('External entities are not supported');
      if (body[i] !== "'" && body[i] !== '"') continue;
      const end = body.indexOf(body[i], i + 1);
      if (end < 0) throw new SyntaxError('Unclosed DOCTYPE');
      const value = body.slice(i + 1, end);
      i = end + 1;
      if (++count > limits.maxEntityCount) throw new RangeError('Maximum entity count exceeded');
      if (value.length > limits.maxEntitySize)
        throw new RangeError(
          'Entity "' +
            key +
            '" size ' +
            value.length +
            ' exceeds maximum allowed size ' +
            limits.maxEntitySize,
        );
      if (!value.includes('&') && !isUnsafe(value, [XML, HTML])) map[key] = value;
    } else i++;
  }
  return map;
}
function decode(decoder, limits, text, name, path) {
  if (!limits.enabled || !text.includes('&')) return text;
  const {allowedTags, tagFilter} = limits;
  if (allowedTags && !(Array.isArray(allowedTags) ? allowedTags.includes(name) : allowedTags(name, path)))
    return text;
  if (tagFilter && !tagFilter(name, path)) return text;
  return decoder.decode(text);
}
module.exports = {settings, create, register, declarations, decode};
