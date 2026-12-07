'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const content = require('vcontent-type');
const nonAscii = /[^\x00-\x7f]/;
const decimal = /^[0-9]+$/;
const TYPE_ONLY = Object.freeze({parameters:false});
function headers(request) {
  if (!request || typeof request !== 'object') throw new TypeError('Request must have a headers object');
  const fields=request.headers;
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new TypeError('Request must have a headers object');
  return fields;
}
const own = (value,key) => Object.hasOwn(value,key) ? value[key] : undefined;
function indicated(fields) {
  if (own(fields,'transfer-encoding') !== undefined) return true;
  const value = own(fields,'content-length');
  if (typeof value !== 'string' || !value.length) return false;
  // The explicit end check also works on runtimes with permissive $ semantics.
  return decimal.test(value) && value.charCodeAt(value.length-1) >= 48 && value.charCodeAt(value.length-1) <= 57;
}
function hasBody(request) { return indicated(headers(request)); }
function read(value, parameters) {
  if (typeof value !== 'string') throw new TypeError('Content type must be a string');
  const semi=value.indexOf(';'), end=semi<0?value.length:semi;
  // Check the original name before content-type lowercases Kelvin signs etc.
  if (nonAscii.test(value.slice(0,end))) return null;
  return content.parse(value,parameters?undefined:TYPE_ONLY);
}
// Specialize the type-only caller: parameters are deliberately ignored. This
// avoids a fresh parameter dictionary and result object on every match.
function nameOf(value) {
  if(typeof value!=='string')throw new TypeError('Content type must be a string');
  const semi=value.indexOf(';');let start=0,end=semi<0?value.length:semi;
  while(start<end&&(value.charCodeAt(start)===32||value.charCodeAt(start)===9))start++;
  while(end>start&&(value.charCodeAt(end-1)===32||value.charCodeAt(end-1)===9))end--;
  const name=value.slice(start,end);
  return nonAscii.test(name)?null:name.toLowerCase();
}
class MatchPlan {
  constructor(expected) {
    if (!content.isTypeValid(expected)) throw new TypeError('Invalid mime type');
    const normalized=expected.toLowerCase(), slash=normalized.indexOf('/');
    this.major=normalized.slice(0,slash);
    this.minor=normalized.slice(slash+1);
    this.suffix=this.minor.startsWith('*+') ? this.minor.slice(1) : null;
    this.exact=this.major!=='*'&&this.minor!=='*'&&this.suffix===null?normalized:null;
  }
  accepts(actual) {
    if (typeof actual!=='string'||nonAscii.test(actual)) return false;
    const value=actual.toLowerCase();
    if(this.exact!==null)return value===this.exact;
    if(!content.isTypeValid(value))return false;
    const slash=value.indexOf('/');
    if (this.major!=='*' && value.slice(0,slash)!==this.major) return false;
    if (this.minor==='*') return true;
    if (this.suffix!==null) return value.length-slash-1>this.suffix.length && value.endsWith(this.suffix);
    return value.slice(slash+1)===this.minor;
  }
}
module.exports={headers,own,indicated,hasBody,read,nameOf,MatchPlan};
