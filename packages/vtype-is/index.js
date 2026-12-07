'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const {MatchPlan,read,nameOf,headers,own,indicated,hasBody}=require('./matching.cjs');
function DEFAULT_LOOKUP(value) {
  if (value==='json') return 'application/json';
  if (value==='multipart') return 'multipart/*';
  if (value==='urlencoded') return 'application/x-www-form-urlencoded';
}
function normalize(value,options) {
  if (typeof value!=='string') throw new TypeError('Type must be a string');
  if (value.includes('/')) return value;
  if (value.startsWith('+')) return '*/*'+value;
  const lookup=options?.lookup??DEFAULT_LOOKUP;
  if (typeof lookup!=='function') throw new TypeError('lookup must be a function');
  const result=lookup(value);
  if (result==null) return value;
  if (typeof result!=='string' && !(Array.isArray(result) && result.every(x=>typeof x==='string'))) throw new TypeError('lookup must return a string or string array');
  return result;
}
function DEFAULT_PARAMETER_VALUE(key,value) {return key==='charset'?value.toLowerCase():value;}
function match(expected) {const plan=new MatchPlan(expected);return value=>plan.accepts(value);}
class TypeIs {
  #entries=[];
  #parameters=false;
  #normalize;
  constructor(types,options) {
    if (!Array.isArray(types)) throw new TypeError('types must be an array');
    if (options!=null && (typeof options!=='object'||Array.isArray(options))) throw new TypeError('options must be an object');
    this.#normalize=options?.parameterValue??DEFAULT_PARAMETER_VALUE;
    if (typeof this.#normalize!=='function') throw new TypeError('parameterValue must be a function');
    for (const key of types) {
      const parsed=read(key,true);
      if (!parsed) throw new TypeError('Invalid mime type');
      const params=Object.entries(parsed.parameters).map(([name,value])=>[name,this.#normalize(name,value)]);
      const values=normalize(parsed.type,options),alternatives=Array.isArray(values)?values:[values];
      for (const value of alternatives) this.#entries.push({key,plan:new MatchPlan(value),params});
      if(params.length)this.#parameters=true;
    }
  }
  is(value) {
    if(!this.#parameters){const name=nameOf(value);return name===null?undefined:this.#select(name,null);}
    const parsed=read(value,true);return parsed?this.contentType(parsed):undefined;
  }
  request(request) {
    const fields=headers(request);
    if (!indicated(fields)) return;
    let value=own(fields,'content-type');
    if (Array.isArray(value)) value=value[0];
    if (typeof value==='string' && value) return this.is(value);
  }
  contentType(value) {
    if (!value || typeof value!=='object') throw new TypeError('Content type must be an object');
    return this.#select(value.type,value.parameters);
  }
  #select(type,parameters) {
    for (const entry of this.#entries) {
      if (!entry.plan.accepts(type)) continue;
      let found=true;
      for (const [name,expected] of entry.params) {
        const actual=parameters && own(parameters,name);
        if(typeof actual!=='string' || this.#normalize(name,actual)!==expected){found=false;break;}
      }
      if(found)return entry.key;
    }
  }
}
exports.TypeIs=TypeIs;
exports.hasBody=hasBody;
exports.normalize=normalize;
exports.match=match;
exports.DEFAULT_LOOKUP=DEFAULT_LOOKUP;
exports.DEFAULT_PARAMETER_VALUE=DEFAULT_PARAMETER_VALUE;
Object.freeze(exports);
