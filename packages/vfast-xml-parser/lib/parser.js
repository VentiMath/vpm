'use strict';

const number = require('vstrnum');
const {Matcher, Expression, ExpressionSet} = require('vpath-expression-matcher');
const scan = require('./scan.js');
const entities = require('./entities.js');
const {validate} = require('./validator.js');
const {check, safe} = require('./util.js');

const meta = Symbol('XML Node Metadata');
const utf8 = new TextDecoder('utf-8', {ignoreBOM: true});
const defaults = Object.freeze({
  textNodeName: '#text',
  attributeNamePrefix: '@_',
  ignoreAttributes: true,
  trimValues: true,
  jPath: true,
  parseTagValue: true,
  maxNestedTags: 100,
  strictReservedNames: true,
  onDangerousProperty: (name) => '__' + name,
  processEntities: entities.settings(),
  numberParseOptions: Object.freeze({leadingZeros: true, hex: true, eNotation: true, unicode: false}),
  stopNodes: Object.freeze([]),
  unpairedTags: Object.freeze([]),
});
function configuration(options) {
  if (!options) return defaults;
  const o = {...defaults, ...options};
  if (!Number.isSafeInteger(o.maxNestedTags) || o.maxNestedTags < 0)
    throw new RangeError('Invalid maxNestedTags');
  for (const field of ['textNodeName', 'cdataPropName', 'commentPropName', 'attributesGroupName']) {
    if (o[field] !== false && o[field] !== undefined) check(o[field], field);
  }
  for (const field of ['unpairedTags', 'ignoreAttributes', 'stopNodes'])
    if (o[field] !== defaults[field] && Array.isArray(o[field]))
      o[field] = Object.freeze(
        o[field].map((v) => (v instanceof RegExp ? new RegExp(v.source, v.flags) : v)),
      );
  if (o.htmlEntities && typeof o.htmlEntities === 'object')
    o.htmlEntities = Object.freeze({...o.htmlEntities});
  if (o.processEntities !== defaults.processEntities) o.processEntities = entities.settings(o.processEntities);
  if (o.numberParseOptions !== defaults.numberParseOptions)
    o.numberParseOptions = Object.freeze({...defaults.numberParseOptions, ...o.numberParseOptions});
  return Object.freeze(o);
}
function valueOf(text, o) {
  if (!text || (!o.trimValues && text !== text.trim())) return text;
  if (text === 'false') return false;
  if (text === 'true') return true;
  return number(text, o.numberParseOptions);
}
function local(o, name) {
  return o.removeNSPrefix ? name.slice(name.indexOf(':') + 1) : name;
}
function skip(filter, key, path) {
  if (typeof filter === 'function') return filter(key, path);
  if (!filter) return false;
  for (const rule of filter) {
    if (typeof rule === 'string') {
      if (rule === key) return true;
    } else {
      rule.lastIndex = 0;
      if (rule.test(key)) return true;
    }
  }
  return false;
}
function put(object, name, value, array) {
  if (!Object.hasOwn(object, name)) object[name] = array ? [value] : value;
  else if (Array.isArray(object[name])) object[name].push(value);
  else object[name] = [object[name], value];
}
function normalized(text) {
  return text.includes('\r') ? text.replace(/\r\n?/g, '\n') : text;
}

// A frame owns exactly one container. On close, fold the child into its
// parent and discard the frame, with no second recursive tree traversal.
class Document {
  constructor(o, decoder, stops) {
    this.o = o;
    this.decoder = decoder;
    this.stops = stops;
    this.stack = [];
    this.root = this.frame('', 0);
    if (
      stops ||
      !o.jPath ||
      o.isArray ||
      o.updateTag ||
      o.tagValueProcessor ||
      o.attributeValueProcessor ||
      typeof o.ignoreAttributes === 'function' ||
      o.processEntities.allowedTags ||
      o.processEntities.tagFilter
    ) {
      this.path = new Matcher();
      this.view = this.path.readOnly();
    }
  }
  frame(name, start) {
    return {
      name,
      start,
      out: this.o.preserveOrder ? [] : {},
      pending: '',
      text: undefined,
      attrs: null,
      child: false,
      omit: false,
    };
  }
  location() {
    return this.o.jPath ? this.path?.toString() : this.view;
  }
  attributes(xml, t, f) {
    const o = this.o,
      values = {},
      raw = Object.create(null);
    // Predicates may reference a later attribute in this same tag.
    if (!o.jPath && t.boundary > t.fields && o.ignoreAttributes !== true) {
      scan.attributes(xml, t, (key, value) => {
        raw[local(o, key)] = value;
      });
      this.path.updateCurrent({...raw});
      for (const key of Object.keys(raw)) delete raw[key];
    }
    const declaration = t.name === '?xml';
    if (t.boundary > t.fields && (declaration || o.ignoreAttributes !== true)) {
      scan.attributes(xml, t, (key, value) => {
        if (declaration && key === 'version') this.decoder.setXmlVersion(value === '1.1' ? 1.1 : 1);
        if (o.ignoreAttributes === true || (value === true && !o.allowBooleanAttributes)) return;
        if (o.removeNSPrefix && (key === 'xmlns' || key.startsWith('xmlns:'))) return;
        key = local(o, key);
        if (skip(o.ignoreAttributes, key, this.location())) return;
        let prop = o.attributeNamePrefix + key;
        if (o.transformAttributeName) prop = o.transformAttributeName(prop);
        prop = safe(o, prop, true);
        if (value !== true) {
          value = normalized(value);
          if (o.trimValues) value = value.trim();
          value = entities.decode(this.decoder, o.processEntities, value, f.name, this.location());
          const result = o.attributeValueProcessor
            ? o.attributeValueProcessor(key, value, this.location())
            : value;
          if (result != null) value = o.parseAttributeValue && result === value ? valueOf(value, o) : result;
        }
        raw[key] = values[prop] = value;
      });
    }
    if (!Object.keys(values).length) return;
    this.path?.updateCurrent(raw);
    f.attrs =
      o.attributesGroupName && !(o.preserveOrder && o.attributesGroupName === ':@')
        ? {[o.attributesGroupName]: values}
        : values;
  }
  append(f, text) {
    if (this.o.preserveOrder) f.out.push({[this.o.textNodeName]: text});
    else f.text = f.text === undefined ? text : String(f.text) + text;
  }
  flush(f, leaf) {
    const o = this.o;
    let text = f.pending;
    f.pending = '';
    if (o.trimValues) text = text.trim();
    if (!text) return;
    text = entities.decode(this.decoder, o.processEntities, text, f.name, this.location());
    const result = o.tagValueProcessor
      ? o.tagValueProcessor(f.name, text, this.location(), !!f.attrs, leaf && !f.child)
      : text;
    if (result != null) text = o.parseTagValue && text === result ? valueOf(text, o) : result;
    this.append(f, text);
  }
  special(f, key, text) {
    this.flush(f, false);
    if (key) {
      f.child = true;
      if (this.o.preserveOrder) f.out.push({[key]: [{[this.o.textNodeName]: text}]});
      else put(f.out, key, text, false);
    } else {
      const result = this.o.tagValueProcessor?.(f.name, text, this.location(), false, true);
      const coerce = this.o.parseTagValue && (!this.o.tagValueProcessor || result === text);
      this.append(f, coerce ? valueOf(text, this.o) : (result ?? text));
      f.child = true;
    }
  }
  close(end) {
    const f = this.stack.pop(),
      o = this.o;
    const parent = this.stack.at(-1) || this.root;
    this.flush(f, true);
    let output = f.out;
    if (!f.omit) {
      if (o.preserveOrder) {
        const entry = {[f.name]: output};
        if (f.attrs) entry[':@'] = f.attrs;
        if (o.captureMetaData) entry[meta] = {startIndex: f.start, endIndex: end};
        parent.out.push(entry);
      } else {
        if ((!f.child || !Object.keys(output).length) && !f.attrs && !o.alwaysCreateTextNode)
          output = f.text ?? '';
        else {
          if (f.text !== undefined || (!f.child && o.alwaysCreateTextNode))
            output[o.textNodeName] = f.text ?? '';
          if (f.attrs)
            for (const [prop, value] of Object.entries(f.attrs)) {
              const key = prop.startsWith(o.attributeNamePrefix)
                ? prop.slice(o.attributeNamePrefix.length)
                : prop;
              const array = o.isArray?.(prop, o.jPath ? this.location() + '.' + key : this.view, true, true);
              put(output, prop, value, array);
            }
          if (o.captureMetaData) output[meta] = {startIndex: f.start, endIndex: end};
        }
        put(parent.out, f.name, output, o.isArray?.(f.name, this.location(), !f.child));
      }
      parent.child = true;
    }
    this.path?.pop();
  }
  read(xml) {
    const o = this.o,
      stack = this.stack;
    let dtd = false;
    for (let pos = xml[0] === '\uFEFF' ? 1 : 0; pos < xml.length; ) {
      let t;
      try {
        t = scan.next(xml, pos);
      } catch (error) {
        if (xml.startsWith('</', pos)) throw new SyntaxError('Closing Tag is not closed.');
        throw error;
      }
      pos = t.end;
      const f = stack.at(-1) || this.root;
      if (t.kind === 'text') {
        if (f !== this.root || t.value.trim()) f.pending += normalized(t.value);
      } else if (t.kind === 'close') {
        if (o.unpairedTags.includes(t.name))
          throw new SyntaxError('Unpaired tag can not be used as closing tag: </' + t.name + '>');
        if (stack.length) this.close(t.end);
        else this.flush(f, true);
      } else if (t.kind === 'comment') {
        if (o.commentPropName) this.special(f, o.commentPropName, normalized(t.value));
      } else if (t.kind === 'cdata') {
        this.special(f, o.cdataPropName, normalized(t.value));
      } else if (t.kind === 'doctype') {
        if (dtd) throw new SyntaxError('Multiple DOCTYPE declarations found.');
        dtd = true;
        if (o.processEntities.enabled)
          this.decoder.addInputEntities(entities.declarations(t.value, o.processEntities));
      } else {
        const pi = t.kind === 'pi';
        if (pi && (o.ignorePiTags || (t.name === '?xml' && o.ignoreDeclaration))) {
          if (t.name === '?xml')
            scan.attributes(xml, t, (k, v) => {
              if (k === 'version') this.decoder.setXmlVersion(v === '1.1' ? 1.1 : 1);
            });
          continue;
        }
        this.flush(f, false);
        if (!pi && o.maxNestedTags && stack.length >= o.maxNestedTags)
          throw new RangeError('Maximum nested tags exceeded');
        let name = local(o, t.name);
        if (o.transformTagName) name = o.transformTagName(name);
        name = safe(o, name);
        const child = this.frame(name, t.start);
        const ns = o.removeNSPrefix ? t.name.indexOf(':') : -1;
        this.path?.push(name, null, ns < 0 ? null : t.name.slice(0, ns));
        if (t.fields < t.boundary && (o.ignoreAttributes !== true || t.name === '?xml'))
          this.attributes(xml, t, child);
        if (o.updateTag) {
          const attrs = child.attrs || {};
          const replace = o.updateTag(name, this.location(), attrs);
          if (replace === false) child.omit = true;
          if (typeof replace === 'string') child.name = safe(o, replace);
          if (Object.getPrototypeOf(attrs) !== Object.prototype)
            throw new Error('Invalid attribute prototype');
          for (const key of Object.keys(attrs)) check(key);
          child.attrs = Object.keys(attrs).length ? attrs : null;
        }
        stack.push(child);
        const stop = this.stops?.matchesAny(this.path);
        if (pi || t.single || o.unpairedTags.includes(name)) {
          if ((pi || stop) && o.preserveOrder) this.append(child, '');
          this.close(t.end);
        } else if (stop) {
          const end = scan.rawEnd(xml, t);
          this.append(child, normalized(xml.slice(pos, end.start)));
          this.close(end.end);
          pos = end.end;
        }
      }
    }
    while (stack.length) this.close(xml.length);
    if (this.root.text !== undefined) this.root.out[o.textNodeName] = this.root.text;
    return this.root.out;
  }
}
class XMLParser {
  #busy = false;
  #external = Object.create(null);
  #decoder;
  #stops;
  #o;
  constructor(options) {
    const o = (this.#o = configuration(options));
    this.#decoder = entities.create(o);
    if (o.stopNodes.length) {
      this.#stops = new ExpressionSet();
      for (const rule of o.stopNodes) {
        this.#stops.add(
          typeof rule === 'string'
            ? new Expression(rule.startsWith('*.') ? '.' + rule.slice(1) : rule)
            : rule,
        );
      }
    }
  }
  static getMetaDataSymbol() {
    return meta;
  }
  get options() {
    return this.#o;
  }
  get externalEntities() {
    return Object.freeze(Object.assign(Object.create(null), this.#external));
  }
  addEntity(name, value) {
    if (this.#busy) throw new Error('Cannot register an entity during parsing');
    entities.register(name, value);
    this.#decoder.addExternalEntity?.(name, value);
    this.#external[name] = value;
  }
  parse(input, validation = false) {
    if (this.#busy) throw new Error('Parser cannot be reentered');
    this.#busy = true;
    try {
      const xml = input instanceof Uint8Array ? utf8.decode(input) : input;
      if (typeof xml !== 'string') throw new TypeError('Expected XML string or Uint8Array');
      if (validation) {
        const result = validate(xml, validation === true ? {} : validation);
        if (result.err) {
          const {msg, line, col} = result.err;
          throw new Error(msg + ':' + line + ':' + col);
        }
      }
      this.#decoder.reset();
      this.#decoder.setXmlVersion(1.0);
      return new Document(this.#o, this.#decoder, this.#stops).read(xml);
    } finally {
      this.#busy = false;
    }
  }
}
module.exports = XMLParser;
