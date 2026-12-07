'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const tokenBytes = new Uint8Array(128);
for (const char of "!#$%&'*+-.^_`|~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz") tokenBytes[char.charCodeAt(0)] = 1;
const invalidText = /[^\t\x20-\x7e\x80-\xff]/;
const escapes = /["\\]/g;
const ows = code => code === 32 || code === 9;

function bounds(value, start, end) {
  return typeof value === 'string' && Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end && end <= value.length;
}
function isTokenValid(value, start = 0, end = typeof value === 'string' ? value.length : 0) {
  if (!bounds(value,start,end)) return false;
  for (let i=start;i<end;i++) if (tokenBytes[value.charCodeAt(i)] !== 1) return false;
  return true;
}
function isTypeValid(value, start = 0, end = typeof value === 'string' ? value.length : 0) {
  if (!bounds(value,start,end)) return false;
  let slash = -1;
  for (let i=start;i<end;i++) {
    const code = value.charCodeAt(i);
    if (code === 47 && slash < 0) slash = i;
    else if (tokenBytes[code] !== 1) return false;
  }
  return slash > start && slash < end - 1;
}
function format(content) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) throw new TypeError('content type must be an object');
  const {type,parameters} = content;
  if (!isTypeValid(type)) throw new TypeError('invalid media type');
  let output = type;
  if (parameters == null) return output;
  if (typeof parameters !== 'object' || Array.isArray(parameters)) throw new TypeError('parameters must be an object');
  for (const name of Object.keys(parameters)) {
    if (!isTokenValid(name)) throw new TypeError('invalid parameter name');
    const value = parameters[name];
    if (typeof value !== 'string') throw new TypeError('parameter values must be strings');
    let encoded = value;
    if (!isTokenValid(value)) {
      if (invalidText.test(value)) throw new TypeError('invalid parameter value');
      encoded = '"'+value.replace(escapes,'\\$&')+'"';
    }
    output += '; '+name+'='+encoded;
  }
  return output;
}
function left(header,index) { while (ows(header.charCodeAt(index))) index++; return index; }
function right(header,start,end) { while(end>start && ows(header.charCodeAt(end-1))) end--; return end; }
function boundary(header,start,comma) {
  const semi = header.indexOf(';',start), end = semi < 0 ? header.length : semi;
  if (!comma) return end;
  // Bound the comma search to this segment; repeated semicolons without a
  // comma must not rescan the rest of the header for every parameter.
  const relative = header.slice(start,end).indexOf(',');
  return relative < 0 ? end : start+relative;
}
function quoted(header,start,keep) {
  // A quote closes the value only after an even run of backslashes. Native
  // quote searches skip long plain spans; each preceding run is visited once.
  let end=header.indexOf('"',start);
  while (end>=0) {
    let before=end-1;
    while (before>=start && header.charCodeAt(before)===92) before--;
    if ((end-1-before)%2===0) break;
    end=header.indexOf('"',end+1);
  }
  if (end<0) return null;
  if (!keep) return {end:end+1};
  const raw=header.slice(start,end);
  let slash=raw.indexOf('\\');
  if (slash<0) return {end:end+1,value:raw};
  let value='',segment=0;
  do {
    value+=raw.slice(segment,slash)+raw[slash+1];
    segment=slash+2;
    slash=raw.indexOf('\\',segment);
  } while(slash>=0);
  return {end:end+1,value:value+raw.slice(segment)};
}
function parse(header, options) {
  if (typeof header !== 'string') throw new TypeError('header must be a string');
  let offset=0, comma=false, include=true;
  if (options != null) {
    if (typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
    const {start,comma:stop,parameters} = options;
    if (start !== undefined) {
      if (!Number.isInteger(start) || start<0 || start>header.length) throw new TypeError('start must be an integer within the header');
      offset=start;
    }
    if (stop !== undefined && typeof stop !== 'boolean') throw new TypeError('comma must be a boolean');
    if (parameters !== undefined && typeof parameters !== 'boolean') throw new TypeError('parameters must be a boolean');
    comma=stop === true; include=parameters !== false;
  }
  const start=left(header,offset), parameters=Object.create(null);
  let index=boundary(header,start,comma);
  const type=header.slice(start,right(header,start,index)).toLowerCase();
  if (!include) return {type,index,parameters};
  while (index < header.length && header.charCodeAt(index) === 59) {
    const keyStart=left(header,index+1);
    index=keyStart;
    while (index<header.length) {
      const code=header.charCodeAt(index);
      if (code===61 || code===59 || comma && code===44) break;
      index++;
    }
    if (header.charCodeAt(index) !== 61) continue;
    const name=header.slice(keyStart,right(header,keyStart,index)).toLowerCase();
    const valueStart=left(header,index+1), keep=parameters[name] === undefined;
    if (header.charCodeAt(valueStart) === 34) {
      const result=quoted(header,valueStart+1,keep);
      if (!result) { index=header.length; break; }
      if (keep) Reflect.set(parameters,name,result.value);
      index=boundary(header,result.end,comma);
    } else {
      index=boundary(header,valueStart,comma);
      if (keep) Reflect.set(parameters,name,header.slice(valueStart,right(header,valueStart,index)));
    }
  }
  return {type,index,parameters};
}
exports.parse = parse;
exports.format = format;
exports.isTypeValid = isTypeValid;
exports.isTokenValid = isTokenValid;
Object.freeze(exports);
