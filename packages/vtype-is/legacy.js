'use strict';
// Independent adapter for the Express/body-parser 2.x calling contract.
const media=require('vmedia-typer');
const mime=require('vmime-types');
const {MatchPlan,read,headers,own,indicated,hasBody}=require('./matching.cjs');
function normalize(value) {
  if(typeof value!=='string')return false;
  const lower=value.toLowerCase();
  if(lower==='multipart')return 'multipart/*';
  if(lower==='urlencoded')return 'application/x-www-form-urlencoded';
  if(value[0]==='+')return '*/*'+value;
  return value.includes('/')?value:mime.lookup(value);
}
function pattern(value) {
  if(typeof value!=='string')return null;
  const slash=value.indexOf('/');if(slash<1)return null;
  const major=value.slice(0,slash),minor=value.slice(slash+1);
  if(major!=='*'&&!media.test(major+'/x'))return null;
  if(minor!=='*'){
    if(minor.startsWith('*+')){if(minor.length<3||!media.test('x/x'+minor.slice(1)))return null;}
    else if(!media.test('x/'+minor))return null;
  }
  return new MatchPlan(value);
}
function match(expected,actual) {
  if(typeof actual!=='string'||!media.test(actual))return false;
  return pattern(expected)?.accepts(actual)||false;
}
function choose(value,args,offset) {
  if(typeof value!=='string')return false;
  const parsed=read(value,false);
  if(!parsed||!media.test(parsed.type))return false;
  const supplied=args[offset];if(supplied==null)return parsed.type;
  const list=Array.isArray(supplied)?supplied:args,start=Array.isArray(supplied)?0:offset;
  if(start===list.length)return parsed.type;
  for(let i=start;i<list.length;i++){
    const key=list[i],plan=pattern(normalize(key));
    if(plan?.accepts(parsed.type))return key[0]==='+'||key.includes('*')?parsed.type:key;
  }
  return false;
}
function typeis(request) {const fields=headers(request);return indicated(fields)?choose(own(fields,'content-type'),arguments,1):null;}
function is(value) {
  if(value&&typeof value==='object'){
    const fields=value.headers;
    value=fields&&typeof fields==='object'&&!Array.isArray(fields)?own(fields,'content-type'):undefined;
  }
  return choose(value,arguments,1);
}
module.exports=typeis;
module.exports.is=is;
module.exports.hasBody=hasBody;
module.exports.normalize=normalize;
module.exports.match=match;
Object.freeze(module.exports);
