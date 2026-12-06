'use strict';
// Independent route-expression planner. Input is a validated private token graph.
// Optional groups become ordered alternatives; capture constraints are planned
// before emitting expressions, so captures and keys always have the same order.
const literal = text => text.replace(/[.+*?^${}()[\]|/\\]/g, '\\$&');

// Consume one UTF-16 code unit that cannot begin either excluded literal. Long
// delimiters need a prefix assertion; one-code-unit delimiters fit a character
// class. The longest literal goes first for stable public RegExp sources.
function excluding(a, b = '') {
  const stops = a === b ? [a] : a.length >= b.length ? [a, b] : [b, a];
  const long = stops.filter(text => text.length > 1);
  const short = stops.filter(text => text.length === 1).join('');
  const unit = '[^' + literal(short) + ']';
  return long.length ? '(?:(?!' + long.map(literal).join('|') + ')' + unit + ')' : unit;
}

function expand(tokens) {
  let variants = [[]];
  for (const token of tokens) {
    if (token.type !== 'group') {
      for (const variant of variants) variant.push(token);
      continue;
    }
    const contents = expand(token.tokens);
    const next = [];
    for (const prefix of variants) {
      for (const child of contents) next.push(prefix.concat(child));
      next.push(prefix.slice()); // Present alternatives precede the omitted group.
    }
    variants = next;
  }
  return variants;
}

function emitVariant(tokens, delimiter, segment, keys, originalPath, PathError) {
  const count = tokens.length;
  // Ordinary named routes and wildcard-only routes need no lookahead tables.
  const mixed = tokens.some(token => token.type === 'wildcard') && tokens.some(token => token.type === 'param');
  const wildcardAhead = mixed ? new Array(count + 1).fill(false) : null;
  const textAhead = mixed ? new Array(count + 1).fill('') : null;
  for (let i = mixed ? count - 1 : -1; i >= 0; i--) {
    const token = tokens[i];
    wildcardAhead[i] = token.type === 'wildcard' ||
      (!(token.type === 'text' && token.value.includes(delimiter)) && wildcardAhead[i + 1]);
    if (token.type === 'text') textAhead[i] = token.value + textAhead[i + 1];
  }
  let expression = '';
  let separator = '', afterWildcard = '', previous = '', hasParam = false, hasWildcard = false;
  for (let i = 0; i < count; i++) {
    const token = tokens[i];
    if (token.type === 'text') {
      expression += literal(token.value);
      separator += token.value;
      if (previous === 'wildcard') afterWildcard += token.value;
      if (token.value.includes(delimiter)) hasParam = hasWildcard = false;
      continue;
    }
    if (previous && !separator)
      throw new PathError('Missing text before "' + token.name + '" ' + token.type, originalPath);
    let body;
    if (token.type === 'param') {
      // A segment parameter may not redistribute the preceding wildcard, nor
      // consume the separator needed by a following wildcard. Later ordinary
      // parameters preserve the historical separator-as-value alternative.
      if (hasWildcard) body = excluding(delimiter, separator) + '+';
      else if (mixed && wildcardAhead[i + 1]) body = excluding(delimiter, textAhead[i + 1]) + '+';
      else if (hasParam) body = excluding(delimiter, separator) + '+|' + literal(separator);
      else body = segment;
      hasParam = true;
    } else {
      if (hasWildcard) body = excluding(separator) + '+';
      else if (afterWildcard) body = excluding(afterWildcard) + '+|' + segment;
      else body = '[^]+';
      afterWildcard = '';
      hasWildcard = true;
    }
    keys.push(token);
    expression += '(' + body + ')';
    previous = token.type;
    separator = '';
  }
  return expression;
}

module.exports = function lower(tokens, delimiter, keys, originalPath, PathError) {
  const segment = excluding(delimiter) + '+';
  // Most caller routes have no optional groups: emit the validated sequence
  // directly instead of allocating an alternative and per-token operation list.
  if (!tokens.some(token => token.type === 'group'))
    return emitVariant(tokens, delimiter, segment, keys, originalPath, PathError);
  const expressions = [];
  for (const variant of expand(tokens))
    expressions.push(emitVariant(variant, delimiter, segment, keys, originalPath, PathError));
  return expressions.join('|');
};
