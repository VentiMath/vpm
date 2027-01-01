'use strict';
const scan = require('./scan.js');
const {name: validName} = require('vxml-naming');

function location(xml, index) {
  let line = 1, from = 0;
  for (let i = 0; i < index; i++) {
    const ch = xml.charCodeAt(i);
    if (ch === 13 || ch === 10) {
      if (ch === 13 && i + 1 < index && xml.charCodeAt(i + 1) === 10) i++;
      line++;
      from = i + 1;
    }
  }
  return {line, col: index - from + 1};
}
function references(value, offset, attr) {
  let p = 0;
  while ((p = value.indexOf('&', p)) >= 0) {
    const end = value.indexOf(';', p + 1);
    const name = end < 0 ? '' : value.slice(p + 1, end);
    let valid;
    if (name[0] === '#') {
      const cp = /^#x[0-9a-f]+$/i.test(name)
        ? Number.parseInt(name.slice(2), 16)
        : /^#\d+$/.test(name)
          ? Number(name.slice(1))
          : 0;
      valid = cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) && cp !== 0xfffe && cp !== 0xffff;
    } else valid = validName(name);
    if (!valid)
      scan.problem(
        attr ? 'Invalid entity reference in attribute.' : "char '&' is not expected.",
        offset + p,
        'InvalidChar',
      );
    p = end + 1;
  }
}

exports.validate = function validate(xml, options = {}) {
  const parents = [],
    voids = new Set(options.unpairedTags);
  let root = false,
    hasDTD = false;
  const first = xml.charCodeAt(0) === 0xfeff ? 1 : 0;
  try {
    for (let p = first; p < xml.length; ) {
      const t = scan.next(xml, p);
      p = t.end;
      const {name, kind, start} = t;
      if (kind === 'text') {
        if (!parents.length) {
          const bad = t.value.search(/\S/);
          if (bad >= 0 && root) scan.problem('Extra text at the end', start + bad, 'InvalidXml');
          if (bad >= 0)
            scan.problem("char '" + t.value[bad] + "' is not expected.", start + bad, 'InvalidChar');
        } else references(t.value, start, false);
      } else if (kind === 'comment') {
        if (t.value.includes('--') || t.value.endsWith('-')) scan.problem('Invalid XML comment.', start);
      } else if (kind === 'pi') {
        if (name === '?xml' && start !== first)
          scan.problem('XML declaration allowed only at the start of the document.', start, 'InvalidXml');
      } else if (kind === 'doctype') {
        if (root || hasDTD) scan.problem('Unexpected DOCTYPE.', start, 'InvalidXml');
        hasDTD = true;
      } else if (kind === 'cdata') {
        if (!parents.length) scan.problem('CDATA outside root.', start, 'InvalidXml');
      } else if (kind === 'close') {
        if (xml.slice(t.fields, t.boundary).trim())
          scan.problem("Closing tag '" + name + "' can't have attributes or invalid starting.", start);
        const open = parents.pop();
        if (!open) scan.problem("Closing tag '" + name + "' has not been opened.", start);
        if (open.name !== name) {
          const {line, col} = location(xml, open.start);
          // A mismatch is a validation result. Building an Error and collecting
          // a JS stack for it dominated the time needed to read short documents.
          const msg = `Expected closing tag '${open.name}' (opened in line ${line}, col ${col}) instead of closing tag '${name}'.`;
          return {err: {code: 'InvalidTag', msg, ...location(xml, start)}};
        }
      } else {
        if (!validName(name)) scan.problem("Tag '" + name + "' is an invalid name.", start + 1);
        if (!parents.length && root) scan.problem('Multiple possible root nodes found.', start, 'InvalidXml');
        root = true;
        if (t.fields < t.boundary) {
          const seen = new Set();
          scan.attributes(
            xml,
            t,
            (key, value, index, from) => {
              if (value === true && !options.allowBooleanAttributes)
                scan.problem("boolean attribute '" + key + "' is not allowed.", index, 'InvalidAttr');
              if (!validName(key))
                scan.problem("Attribute '" + key + "' is an invalid name.", index, 'InvalidAttr');
              if (seen.has(key)) scan.problem("Attribute '" + key + "' is repeated.", index, 'InvalidAttr');
              seen.add(key);
              if (value !== true) {
                if (value.includes('<')) scan.problem("Invalid '<' in attribute.", from, 'InvalidAttr');
                references(value, from, true);
              }
            },
            true,
          );
        }
        if (!t.single && !voids.has(name)) parents.push(t);
      }
    }
    if (!root) scan.problem('Start tag expected.', first, 'InvalidXml');
    if (parents.length) scan.problem("Unclosed tag '" + parents.at(-1).name + "'.", parents.at(-1).start);
    return true;
  } catch (e) {
    if (!(e instanceof SyntaxError) || e.at === undefined) throw e;
    return {err: {code: e.code, msg: e.message, ...location(xml, e.at)}};
  }
};
