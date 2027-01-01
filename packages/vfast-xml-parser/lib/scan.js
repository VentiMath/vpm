'use strict';

// Tokens carry offsets in the original string, even when text will be
// normalized. Only the consumer decides whether to interpret attributes.
const ws = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r';
function problem(msg, at, code = 'InvalidTag') {
  throw Object.assign(new SyntaxError(msg), {at, code});
}
function enclosed(xml, start, marker, kind, width, diagnostic) {
  const end = xml.indexOf(marker, start + width);
  if (end < 0) problem(diagnostic, start);
  return {kind, start, end: end + marker.length, value: xml.slice(start + width, end)};
}
function declaration(xml, start) {
  let depth = 0;
  for (let p = start + 9; p < xml.length; p++) {
    const ch = xml[p];
    if (ch === '"' || ch === "'") {
      p = xml.indexOf(ch, p + 1);
      if (p < 0) break;
    } else if (ch === '[') depth++;
    else if (ch === ']') depth--;
    else if (ch === '>' && !depth)
      return {kind: 'doctype', start, end: p + 1, value: xml.slice(start + 9, p)};
    else if (ch === '<' && xml.startsWith('<!--', p))
      p = enclosed(xml, p, '-->', 'comment', 4, 'Comment is not closed.').end - 1;
  }
  problem('Unclosed DOCTYPE', start);
}
function next(xml, start) {
  if (xml[start] !== '<') {
    const mark = xml.indexOf('<', start);
    const end = mark < 0 ? xml.length : mark;
    return {kind: 'text', start, end, value: xml.slice(start, end)};
  }
  if (xml[start + 1] === '!') {
    if (xml.startsWith('<!--', start))
      return enclosed(xml, start, '-->', 'comment', 4, 'Comment is not closed.');
    if (xml.startsWith('<![CDATA[', start))
      return enclosed(xml, start, ']]>', 'cdata', 9, 'CDATA is not closed.');
    if (xml.startsWith('<!DOCTYPE', start)) return declaration(xml, start);
    if (xml.startsWith('<![CDATA', start)) problem('CDATA is not closed.', start);
    problem('Unknown XML declaration.', start);
  }
  const close = xml[start + 1] === '/',
    pi = xml[start + 1] === '?';
  const from = start + (close ? 2 : 1);
  let p = from;
  if (ws(xml[p])) problem("Invalid space after '<'.", start);
  while (
    p < xml.length &&
    !ws(xml[p]) &&
    xml[p] !== '>' &&
    !(xml[p] === '/' && (xml[p + 1] === '>' || ws(xml[p + 1]))) &&
    !(pi && xml.startsWith('?>', p))
  )
    p++;
  const name = xml.slice(from, p),
    fields = p;
  for (; p < xml.length; p++) {
    const ch = xml[p];
    if (!pi && (ch === '"' || ch === "'")) {
      p = xml.indexOf(ch, p + 1);
      if (p < 0) problem("Attributes for '" + name + "' have open quote.", fields, 'InvalidAttr');
    } else if (ch === '>' && (!pi || xml[p - 1] === '?')) {
      const single = !close && !pi && xml[p - 1] === '/';
      return {
        kind: pi ? 'pi' : close ? 'close' : 'element',
        start,
        end: p + 1,
        name,
        single,
        fields,
        boundary: p - (single || pi ? 1 : 0),
      };
    }
  }
  if (pi) problem('Pi Tag is not closed.', start);
  if (!close) problem("Unclosed tag '" + name + "'.", start);
  problem("Closing tag '" + name + "' doesn't have proper closing.", xml.length);
}

// The callback receives lexical positions, so validator diagnostics don't
// require a second search for a duplicated attribute or its value.
function attributes(xml, token, visit, strict) {
  let p = token.fields;
  const limit = token.boundary;
  while (p < limit) {
    const before = p;
    while (ws(xml[p])) p++;
    if (p >= limit) break;
    const start = p;
    while (p < limit && xml[p] !== '=' && !ws(xml[p])) p++;
    if (p === start) {
      if (strict) problem("boolean attribute '=' is not allowed.", p, 'InvalidAttr');
      p++;
      continue;
    }
    const name = xml.slice(start, p);
    if (strict && (before === start || name === '/'))
      problem("Attribute '" + name + "' has no space in starting.", start, 'InvalidAttr');
    const end = p;
    while (ws(xml[p])) p++;
    if (xml[p] !== '=') {
      visit(name, true, start, start);
      p = end;
      continue;
    }
    p++;
    while (ws(xml[p])) p++;
    const quote = xml[p];
    if (quote !== '"' && quote !== "'") {
      if (strict) problem("Attribute '" + name + "' is without value.", start, 'InvalidAttr');
      while (p < limit && !ws(xml[p])) p++;
      continue;
    }
    const from = ++p;
    p = xml.indexOf(quote, from);
    if (p < 0 || p > limit) problem("Attribute '" + name + "' is not closed.", start, 'InvalidAttr');
    visit(name, xml.slice(from, p), start, from);
    p++;
  }
}

// Inside a stop node a literal '<' need not start an XML tag. Track only
// exact same-name boundaries and skip XML constructs that can quote them.
function rawEnd(xml, token) {
  let depth = 1,
    pos = token.end;
  while ((pos = xml.indexOf('<', pos)) >= 0) {
    const at = pos++;
    if (xml.startsWith('<!--', at) || xml.startsWith('<![CDATA[', at) || xml[pos] === '?') {
      pos = next(xml, at).end;
      continue;
    }
    const begin = pos + (xml[pos] === '/' ? 1 : 0);
    if (!xml.startsWith(token.name, begin)) continue;
    const after = xml[begin + token.name.length];
    if (!ws(after) && after !== '>' && after !== '/') continue;
    const nested = next(xml, at);
    if (nested.kind === 'close') {
      if (--depth === 0) return nested;
    } else if (!nested.single) depth++;
    pos = nested.end;
  }
  problem('Unexpected end of ' + token.name, token.start);
}
module.exports = {next, rawEnd, attributes, problem};
