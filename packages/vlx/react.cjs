'use strict';
const React=require('react');
const {parse,VlxError}=require('./source.cjs');
// Keep the parser and glyph pool outside the initial React entry. Bundlers that
// support dynamic imports split this into a chunk requested on first use.
let pending,resolved;
const Defaults=React.createContext({});
function MathProvider({children,scrollLabel,loadingFallback}){
 const parent=React.useContext(Defaults);
 const value=React.useMemo(()=>({...parent,...(scrollLabel===undefined?{}:{scrollLabel}),...(loadingFallback===undefined?{}:{loadingFallback})}),[parent,scrollLabel,loadingFallback]);
 return React.createElement(Defaults.Provider,{value},children);
}
const waiting=new Set();
function subscribe(fn){waiting.add(fn);return ()=>waiting.delete(fn);}
function snapshot(){return resolved;}
function load(){
 if(!pending)pending=import('./react-renderer.mjs').then(module=>{
  resolved=module.default;
  for(const notify of waiting)notify();
  return {Renderer:resolved};
 },cause=>{
  pending=undefined;
  return {error:new VlxError('LOAD','Could not load math renderer',{cause})};
 });
 return pending;
}
function Unavailable({error,props}){
 const Renderer=React.useSyncExternalStore(subscribe,snapshot,snapshot);
 if(Renderer)return React.createElement(Renderer,props);
 const source=props.source??props.tex;
 const {fallback}=props;
 return typeof fallback==='function'?fallback(error,source):fallback===undefined?source:fallback;
}
// Pass the attempt through Suspense. React may replay the suspended child
// many times. Only a new caller can start a fresh download after failure.
function Loaded({attempt,props}){
 const result=resolved?null:React.use(attempt);
 const Renderer=resolved||result.Renderer;
 return Renderer?React.createElement(Renderer,props):React.createElement(Unavailable,{error:result.error,props});
}
function component(mode){
 return function VentiLaTeX({loadingFallback,...props}){
  const defaults=React.useContext(Defaults);
  const label=props.scrollLabel===undefined?defaults.scrollLabel:props.scrollLabel;
  const loading=loadingFallback===undefined?defaults.loadingFallback:loadingFallback;
  const source=mode==='text'||mode==='document'?props.source:props.tex;
  const plain=React.useMemo(()=>{
   if(mode!=='text')return null;
   try{const document=parse(source);return document.nodes.some(n=>n.kind==='math')?null:document.nodes.map(n=>n.value).join('');}
   catch(error){if(error instanceof VlxError)return null;throw error;}
  },[source]);
  if(plain!==null)return React.createElement('span',{className:props.className,style:props.style},plain);
  const fallback=loading===undefined?React.createElement('span',null,source):loading;
  return React.createElement(React.Suspense,{fallback},React.createElement(Loaded,{attempt:resolved?null:load(),props:{...props,scrollLabel:label,mode}}));
 };
}
exports.InlineMath=component('inline');
exports.DisplayMath=component('display');
exports.MathText=component('text');
exports.preloadMath=async()=>{const result=await load();if(result.error)throw result.error.cause;};
exports.MathProvider=MathProvider;

const Document=component('document');
exports.MathDocument=function MathDocument({idPrefix,...props}){const id=React.useId();return React.createElement(Document,{...props,idPrefix:idPrefix??('vlx-'+id.replace(/[^A-Za-z0-9_-]/g,'_'))});};
