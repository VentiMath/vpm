'use strict';
// One scan produces header ranges; each offer resolves its controlling range
// before participating in quality ordering. A specific q=0 must beat a wildcard.
const {parse}=require('vcontent-type');
const media=/^([!#$%&'*+.^_`|~0-9A-Za-z-]+)\/([!#$%&'*+.^_`|~0-9A-Za-z-]+)(?![\s\S])/;
const token=/^[!#$%&'*+.^_`|~0-9A-Za-z-]+(?![\s\S])/;
const none=Object.freeze(Object.create(null));
exports.readHeaders=readHeaders;
function readHeaders(request){
  if(!request||typeof request!=='object')throw new TypeError('request must have headers');
  const h=request.headers;
  if(!h||typeof h!=='object'||Array.isArray(h))throw new TypeError('request must have a headers object');
  return h;
}
function valueOf(request,field){
  const h=readHeaders(request);
  if(!Object.hasOwn(h,field))return;
  const v=h[field];
  if(v===undefined||typeof v==='string')return v;
  return Array.isArray(v)&&v.every(x=>typeof x==='string')?v.join(','):'';
}
function describe(label,params,kind){
  if(!label)return;
  const lower=label.toLowerCase();
  if(kind!=='mediaType')return {label,lower,base:lower.split('-',1)[0]};
  // Validate original ASCII spelling, before case folding can turn Unicode into
  // a legal token. Parameter values other than charset remain case sensitive.
  const m=media.exec(label);
  if(!m)return;
  const keys=Object.keys(params).filter(k=>k!=='q');
  if(keys.some(k=>!token.test(k)))return;
  return {label,lower,major:m[1].toLowerCase(),minor:m[2].toLowerCase(),params,keys};
}
function offer(value,kind){
  if(typeof value!=='string')return;
  if(kind!=='mediaType')return describe(value,none,kind);
  const trimmed=value.replace(/^[ \t]+|[ \t]+$/g,'');
  if(!trimmed.includes(';'))return describe(trimmed,none,kind);
  const p=parse(trimmed);
  return describe(trimmed.slice(0,p.type.length),p.parameters,kind);
}
function ranges(value,kind){
  if(value===undefined)value=kind==='mediaType'?'*/*':kind==='encoding'?'':'*';
  const result=[];let offset=0,position=0,identity=false,min=1;
  while(offset<value.length){
    while(value[offset]===' '||value[offset]==='\t')offset++;
    const p=parse(value,{comma:true,start:offset});
    const item=describe(value.slice(offset,offset+p.type.length),p.parameters,kind);
    if(item){
      // Preserve real-client weights accepted by negotiator, including .5 and
      // q=2. Malformed nonnumeric weights never become acceptable matches.
      const q=Object.hasOwn(p.parameters,'q')?p.parameters.q:undefined;
      item.weight=q?parseFloat(q):1;item.position=position;
      result.push(item);
      if(kind==='encoding'){
        identity ||= item.lower==='identity'||item.lower==='*';
        min=Math.min(min,item.weight||1);
      }
    }
    offset=p.index+1;position++;
  }
  if(kind==='encoding'&&!identity)result.push({label:'identity',lower:'identity',weight:min,position});
  return result;
}
function specificity(offered,accepted,kind){
  if(kind==='mediaType'){
    if(accepted.major!=='*'&&offered.major!==accepted.major)return -1;
    if(accepted.minor!=='*'&&offered.minor!==accepted.minor)return -1;
    for(const key of accepted.keys){
      if(!Object.hasOwn(offered.params,key))return -1;
      const a=accepted.params[key],b=offered.params[key];
      if(key==='charset'?a.toLowerCase()!==b.toLowerCase():a!==b)return -1;
    }
    return (accepted.major==='*'?0:4)+(accepted.minor==='*'?0:2);
  }
  if(offered.lower===accepted.lower)return kind==='language'?4:1;
  if(kind==='language'){
    if(offered.lower===accepted.base)return 2;
    if(offered.base===accepted.lower)return 1;
  }
  return accepted.lower==='*'?0:-1;
}
function preferred(options,kind){
  if(kind!=='encoding'||options==null)return;
  if(typeof options!=='object'||Array.isArray(options))throw new TypeError('encoding options must be an object');
  const p=options.preferred;if(p==null)return;
  if(!Array.isArray(p)||p.some(x=>typeof x!=='string'))throw new TypeError('preferred encodings must be a string array');
  return new Map(p.map(x=>x.toLowerCase()).filter((x,i,a)=>a.indexOf(x)===i).map((x,i)=>[x,i]));
}
function ahead(a,b){
  // [weight, server preference, specificity, parameter count, header, offer].
  for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return a.rank[i]>b.rank[i];
  return false;
}
exports.choose=function(request,field,kind,available,options,first){
  if(available!=null&&!Array.isArray(available))throw new TypeError('available values must be an array');
  const preference=preferred(options,kind),raw=valueOf(request,field);
  if(raw===undefined&&kind!=='encoding'&&available!=null){
    if(first){for(const v of available)if(offer(v,kind))return v;return;}
    return available.filter(v=>offer(v,kind));
  }
  const accepted=ranges(raw,kind),selected=[];let best;
  function add(label,lower,weight,score,count,position,index){
    if(!(weight>0))return;
    const item={label,rank:[weight,-(preference?.get(lower)??Infinity),score,count,-position,-index]};
    if(first){if(!best||ahead(item,best))best=item;}else selected.push(item);
  }
  if(available==null){
    for(const range of accepted)add(range.label,range.lower,range.weight,0,0,range.position,0);
  }else for(let i=0;i<available.length;i++){
    const candidate=offer(available[i],kind);if(!candidate)continue;
    let winner,score=-1,count=-1;
    for(const range of accepted){
      const s=specificity(candidate,range,kind);if(s<0)continue;
      const p=range.keys?.length||0;
      if(!winner||s>score||s===score&&(p>count||p===count&&range.weight>winner.weight)){
        winner=range;score=s;count=p;
      }
    }
    if(winner)add(available[i],candidate.lower,winner.weight,score,count,winner.position,i);
  }
  if(first)return best?.label;
  selected.sort((a,b)=>ahead(a,b)?-1:ahead(b,a)?1:0);
  return selected.map(x=>x.label);
};
