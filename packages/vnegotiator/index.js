'use strict';
// Independently implemented request facade. Preferences are rebuilt per call so
// replacing or editing request headers is immediately visible to middleware.
const {readHeaders,choose}=require('./preferences.cjs');
function Negotiator(request){
  if(!(this instanceof Negotiator))return new Negotiator(request);
  readHeaders(request);
  this.request=request;
}
for(const [kind,field] of Object.entries({mediaType:'accept',charset:'accept-charset',encoding:'accept-encoding',language:'accept-language'})){
  const one=function(available,options){return choose(this.request,field,kind,available,options,true);};
  const many=function(available,options){return choose(this.request,field,kind,available,options,false);};
  const alias='preferred'+kind[0].toUpperCase()+kind.slice(1);
  Negotiator.prototype[kind]=Negotiator.prototype[alias]=one;
  Negotiator.prototype[kind+'s']=Negotiator.prototype[alias+'s']=many;
}
Object.freeze(Negotiator.prototype);
module.exports=Negotiator;
module.exports.Negotiator=Negotiator;
Object.freeze(Negotiator);
