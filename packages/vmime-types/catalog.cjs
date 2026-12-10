'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.

// Integer units encode the current mapping preference: registration tree,
// registry source, media family, then shorter spelling. Keeping the calculation
// in hundredths avoids floating-point ties; later catalog entries win equal ranks.
function preference(type, source) {
  if (type === 'application/octet-stream') return 0;
  const slash = type.indexOf('/');
  const family = type.slice(0, slash), subtype = type.slice(slash + 1);
  let tree = 900;
  if (subtype.startsWith('prs.')) tree = 100;
  else if (subtype.startsWith('x-')) tree = 200;
  else if (subtype.startsWith('x.')) tree = 300;
  else if (subtype.startsWith('vnd.')) tree = 400;
  const registry = source === 'iana' ? 40 : source === 'apache' ? 20 : source === 'nginx' ? 10 : 30;
  const category = family === 'video' ? 3 : family === 'font' || family === 'audio' ? 2 : family === 'application' ? 1 : 0;
  return (tree + registry + category + 1) * 100 - type.length;
}

module.exports = function catalogue(database) {
  const choices = new Map();
  const types = Object.create(null), extensions = Object.create(null);
  const charsets = Object.create(null), headers = Object.create(null);
  for (const type of Object.keys(database)) {
    const record = database[type];
    const charset = record.charset || (type.startsWith('text/') ? 'UTF-8' : false);
    charsets[type] = charset;
    headers[type] = charset ? type + '; charset=' + charset.toLowerCase() : type;
    if (!record.extensions) continue;
    // The owned database already freezes lists; capture a frozen copy for any
    // other catalogue supplied by the internal builder's tests.
    extensions[type] = Object.isFrozen(record.extensions) ? record.extensions : Object.freeze([...record.extensions]);
    const rank = preference(type, record.source);
    for (const extension of record.extensions) {
      const previous = choices.get(extension);
      if (!previous || rank >= previous.rank) choices.set(extension, { type, rank });
    }
  }
  for (const [extension, choice] of choices) types[extension] = choice.type;
  return Object.freeze({
    types: Object.freeze(types), extensions: Object.freeze(extensions),
    charsets: Object.freeze(charsets), headers: Object.freeze(headers),
  });
};
