'use strict';

const {Matcher, Expression, ExpressionSet} = require('vpath-expression-matcher');
const {qName} = require('vxml-naming');

const identity = (_, value) => value;
const empty = Object.freeze([]);
const defaults = Object.freeze({
  attributeNamePrefix: '@_', attributesGroupName: false, textNodeName: '#text',
  ignoreAttributes: true, cdataPropName: false, commentPropName: false,
  format: false, indentBy: '  ', preserveOrder: false, suppressEmptyNode: false,
  suppressUnpairedNode: true, suppressBooleanAttributes: true, oneListGroup: false,
  tagValueProcessor: identity, attributeValueProcessor: identity,
  processEntities: true, maxNestedTags: 100, jPath: true, sanitizeName: false,
  unpairedTags: empty, stopNodes: empty, arrayNodeName: undefined, entities: undefined
});

function snapshot(input) {
  if (input == null || !Object.keys(input).length) return defaults;
  const result = {...defaults};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(input, key)) continue;
    const option = input[key];
    if (option !== undefined) result[key] = option;
  }
  if (!Number.isSafeInteger(result.maxNestedTags) || result.maxNestedTags < 0)
    throw new RangeError('maxNestedTags must be a nonnegative safe integer');
  for (const key of ['tagValueProcessor', 'attributeValueProcessor', 'sanitizeName']) {
    if (key === 'sanitizeName' && !result[key]) continue;
    if (typeof result[key] !== 'function') throw new TypeError('Invalid ' + key);
  }
  for (const key of ['unpairedTags', 'stopNodes', 'ignoreAttributes', 'entities']) {
    const rules = result[key];
    if (key === 'ignoreAttributes' && ['boolean','function'].includes(typeof rules)) continue;
    if (key === 'entities' && rules === undefined) continue;
    if (!Array.isArray(rules)) throw new TypeError('Expected array for ' + key);
    result[key] = Object.freeze(Array.from(rules, rule => {
      if (key === 'entities') {
        const {regex, val} = rule;
        if (regex instanceof RegExp && ['string','function'].includes(typeof val))
          return Object.freeze({regex:new RegExp(regex), val});
      } else if (typeof rule === 'string') return rule;
      else if (key === 'ignoreAttributes' && rule instanceof RegExp) return new RegExp(rule);
      else if (key === 'stopNodes' && rule instanceof Expression) return rule;
      throw new TypeError('Invalid rule for ' + key);
    }));
  }
  return Object.freeze(result);
}


const scalar = value => Object.is(value,-0) ? '-0' : String(value);
// Search once for the first replacement. After that, emit whole spans
// between delimiters without allocating a callback invocation per character.
function escaped(text) {
  const first = text.search(/[&<>"']/);
  if (first < 0) return text;
  let result = '', from = 0;
  for (let i = first; i < text.length; i++) {
    let entity;
    switch (text.charCodeAt(i)) {
      case 38: entity = '&amp;'; break;
      case 60: entity = '&lt;'; break;
      case 62: entity = '&gt;'; break;
      case 34: entity = '&quot;'; break;
      case 39: entity = '&apos;'; break;
      default: continue;
    }
    if (i > from) result += text.slice(from, i);
    result += entity;
    from = i + 1;
  }
  return from === text.length ? result : result + text.slice(from);
}
const structured = v => v !== null && typeof v === 'object' && !(v instanceof Date);

// A writer owns all state for one build. Both projections feed the same
// element writer. The active set tracks ancestors, allowing shared subtrees.
class Writer {
  constructor(options, stops) {
    this.o = options;
    this.stops = stops;
    if (stops || options.sanitizeName || typeof options.ignoreAttributes === 'function') {
      this.path = new Matcher();
      this.view = this.path.readOnly();
    }
    this.active = new Set();
  }

  encode(value) {
    let text = scalar(value);
    if (!this.o.processEntities) return text;
    if (!this.o.entities) return escaped(text);
    for (const {regex,val} of this.o.entities) text = text.replace(new RegExp(regex), val);
    return text;
  }

  name(key, isAttribute) {
    if (!this.o.sanitizeName || qName(key)) return key;
    const fixed = this.o.sanitizeName(key, {isAttribute, matcher:this.view});
    if (typeof fixed !== 'string' || !qName(fixed))
      throw new TypeError('sanitizeName must return a valid XML qualified name');
    return fixed;
  }

  attributes(entries) {
    const {ignoreAttributes:filter, attributeNamePrefix:prefix} = this.o;
    const map = Object.create(null);
    let result = '';
    for (const [key,value] of entries) {
      if (value == null) continue;
      const raw = key.startsWith(prefix) ? key.slice(prefix.length) : key;
      if (typeof filter === 'function' && filter(raw,this.o.jPath ? this.path.toString() : this.view)) continue;
      if (Array.isArray(filter) && filter.some(item => typeof item === 'string'
        ? raw === item : new RegExp(item).test(raw))) continue;
      const name = this.name(raw,true);
      const val = this.o.attributeValueProcessor(raw,value);
      map[name] = scalar(val);
      result += ' ' + name;
      if (!(this.o.suppressBooleanAttributes && String(val) === 'true'))
        result += '="' + this.encode(val).replaceAll('"','&quot;') + '"';
    }
    if (this.path && entries.length) this.path.updateCurrent(map);
    return result;
  }

  enter(value) {
    if (this.active.has(value)) throw new Error('Cyclic XML input');
    this.active.add(value);
  }

  // Collect attributes before matching the path. Cache values, including
  // accessors, so the subsequent content pass never rereads the input.
  split(record, attrs, children) {
    const o = this.o;
    for (const key of Object.keys(record)) {
      const value = record[key];
      if (value === undefined) continue;
      if (key === o.attributesGroupName) {
        if (value != null) for (const pair of Object.entries(value)) attrs.push(pair);
      } else if (o.ignoreAttributes !== true && !o.attributesGroupName &&
                 key !== o.textNodeName && key !== o.cdataPropName && key !== o.commentPropName &&
                 !structured(value) && key.startsWith(o.attributeNamePrefix)) {
        attrs.push([key,value]);
      } else children.push([key,value]);
    }
  }

  nodes(key, value, depth, raw, orderedAttrs) {
    if (value === undefined) return '';
    const o = this.o;
    if (!o.preserveOrder && Array.isArray(value) && !o.oneListGroup) {
      this.enter(value);
      let out = '';
      for (const item of value) out += this.nodes(key,item,depth,raw);
      this.active.delete(value);
      return out;
    }
    const pad = o.format ? (o.preserveOrder ? '\n' : '') + o.indentBy.repeat(depth) : '';
    const tail = o.format && !o.preserveOrder ? '\n' : '';
    if (key === o.commentPropName || key === o.cdataPropName) {
      if (value == null) return '';
      let data;
      if (o.preserveOrder) data = String(value[0]?.[o.textNodeName] ?? '');
      else if (structured(value)) {
        this.enter(value);
        data = '';
        for (const child of Object.keys(value)) data += this.nodes(child,value[child],depth+1,true);
        this.active.delete(value);
      } else data = String(value);
      if (key === o.cdataPropName) return pad + '<![CDATA[' + data.replaceAll(']]>',']]]]><![CDATA[>') + ']]>' + tail;
      return pad + '<!--' + data.replace(/-(?=-|$)/g, '- ') + '-->' + tail;
    }
    if (key === o.textNodeName) return raw ? scalar(value) : this.encode(o.tagValueProcessor(key,value));
    if (o.maxNestedTags && depth >= o.maxNestedTags) throw new Error('Maximum nested tags exceeded');
    this.path?.push(key);
    const instruction = key.startsWith('?');
    const tag = instruction ? key : this.name(key,false);
    const attrs = [], children = [];
    const branch = structured(value);
    if (branch) {
      this.enter(value);
      if (o.preserveOrder) {
        if (o.ignoreAttributes !== true && orderedAttrs) {
          for (const pair of Object.entries(orderedAttrs)) attrs.push(pair);
        }
        for (const node of value) {
          const name = Object.keys(node).find(k => k !== ':@');
          if (name !== undefined) children.push([name,node[name],node[':@']]);
        }
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (structured(item)) this.split(item,attrs,children);
          else children.push([o.textNodeName,item]);
        }
      } else this.split(value,attrs,children);
    }
    const open = '<' + tag + (attrs.length ? this.attributes(attrs) : '');
    const verbatim = raw || (this.stops && this.stops.matchesAny(this.path));
    let content = '';
    const block = children.some(([name]) => name !== o.textNodeName && (!o.preserveOrder || name !== o.cdataPropName));
    if (branch) {
      for (const [name,data,extra] of children) {
        if (instruction && name === o.textNodeName) continue;
        const piece = this.nodes(name,data,depth+1,verbatim,extra);
        if (o.format && o.preserveOrder && block && name === o.textNodeName)
          content += '\n' + o.indentBy.repeat(depth+1);
        content += o.format && o.preserveOrder && !block && name === o.cdataPropName
          ? piece.trimStart() : piece;
      }
      this.active.delete(value);
    } else if (value != null) {
      content = verbatim ? scalar(value) : this.encode(o.tagValueProcessor(key,value));
    }
    this.path?.pop();
    if (instruction) return (o.preserveOrder && !depth ? '' : pad) + open + (content ? ' '+content : '') + '?>' + tail;
    if (o.unpairedTags.includes(tag)) return pad + open + (o.suppressUnpairedNode ? '>' : '/>') + tail;
    if (value === null || (!content && o.suppressEmptyNode)) return pad + open + '/>' + tail;
    let close = '</' + tag + '>';
    if (o.format && block) {
      if (o.preserveOrder) close = pad + close;
      else return pad + open + '>\n' + content + pad + close + tail;
    }
    return pad + open + '>' + content + close + tail;
  }

  write(input) {
    if (input == null) return '';
    const o = this.o;
    if (!o.preserveOrder && Array.isArray(input) && o.arrayNodeName)
      return this.nodes(o.arrayNodeName,input,0,false);
    let out = '';
    for (const item of o.preserveOrder ? input : [input]) {
      for (const key of Object.keys(item)) {
        if (o.preserveOrder && key === ':@') continue;
        out += this.nodes(key,item[key],0,false,o.preserveOrder ? item[':@'] : undefined);
      }
    }
    return out;
  }
}

const building = new WeakSet();
function Builder(input) {
  if (!new.target) return new Builder(input);
  const options = snapshot(input);
  Object.defineProperty(this,'options',{value:options,enumerable:true});
  if (options.stopNodes.length) {
    const stops = new ExpressionSet();
    for (const rule of options.stopNodes) stops.add(typeof rule === 'string' ? new Expression(rule.startsWith('*.') ? '.' + rule.slice(1) : rule) : rule);
    Object.defineProperty(this,'stops',{value:stops.seal()});
  }
}
Builder.prototype.build = function(input) {
  if (building.has(this)) throw new Error('Builder cannot be reentered');
  building.add(this);
  try { return new Writer(this.options,this.stops).write(input); }
  finally { building.delete(this); }
};
module.exports = Builder;
