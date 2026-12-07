"use strict";

// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const findEntity = /[&<>"']/g;
const entities = Array(63).fill('');
entities[34] = '&quot;';
entities[38] = '&amp;';
entities[39] = '&#39;';
entities[60] = '&lt;';
entities[62] = '&gt;';

module.exports = function escapeHtml(value) {
  // Addition deliberately uses the default coercion hint and rejects Symbols.
  // Finish arbitrary user conversion before touching the private search cursor.
  const text = '' + value;
  findEntity.lastIndex = 0;
  if (!findEntity.test(text)) return text;
  let at = findEntity.lastIndex - 1;
  let output = text.slice(0, at);
  let entity = entities[text.charCodeAt(at)];
  for (;;) {
    // Carry the table result into the next iteration: one lookup per character.
    do {
      output += entity;
      const code = text.charCodeAt(++at);
      entity = code < 63 ? entities[code] : '';
    } while (entity);
    const literal = at;
    findEntity.lastIndex = at;
    if (!findEntity.test(text)) return output + text.slice(literal);
    at = findEntity.lastIndex - 1;
    entity = entities[text.charCodeAt(at)];
    output += text.slice(literal, at);
  }
};
