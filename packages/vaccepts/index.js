'use strict';
// Independently implemented Express-facing offer adapter. Negotiation owns
// ranking; this layer keeps the caller's original extensions and return shape.
const Negotiator=require('vnegotiator'),mime=require('vmime-types');
const anyMedia=Negotiator({headers:{}});
function Accepts(request){
  if(!(this instanceof Accepts))return new Accepts(request);
  this.negotiator=Negotiator(request);
}
Object.defineProperty(Accepts.prototype,'headers',{enumerable:true,get(){return this.negotiator.request.headers;}});
function offers(args){
  if(args.length===0||args[0]==null)return [];
  return Array.isArray(args[0])?args[0]:Array.from(args);
}
Accepts.prototype.types=Accepts.prototype.type=function(...args){
  const input=offers(args);
  if(!input.length)return this.negotiator.mediaTypes();
  const headers=this.headers;
  const absent=!Object.hasOwn(headers,'accept')||!headers.accept;
  const normalized=[],original=[];
  for(const value of input){
    if(typeof value!=='string')continue;
    const type=value.includes('/')?value:mime.lookup(value);
    if(!type)continue;
    // Absence allows the first valid offer, never an unknown extension or an
    // invalid media name. An explicit malformed header still rejects offers.
    if(absent){if(anyMedia.mediaType([type])!==undefined)return value;continue;}
    normalized.push(type);original.push(value);
  }
  if(absent)return false;
  const selected=this.negotiator.mediaType(normalized);
  return selected===undefined?false:original[normalized.indexOf(selected)];
};
for(const kind of ['charset','encoding','language']){
  const fn=function(...args){
    const input=offers(args);
    return input.length?(this.negotiator[kind](input)??false):this.negotiator[kind+'s']();
  };
  Accepts.prototype[kind]=Accepts.prototype[kind+'s']=fn;
}
Accepts.prototype.lang=Accepts.prototype.langs=Accepts.prototype.language;
Object.freeze(Accepts.prototype);
module.exports=Accepts;
Object.freeze(Accepts);
